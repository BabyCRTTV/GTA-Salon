#include "SalonGame.h"

#include "Engine/Canvas.h"
#include "Engine/Engine.h"
#include "GameFramework/PlayerController.h"

void ASalonHUD::DrawHUD()
{
    Super::DrawHUD();
    if (!Canvas || !PlayerOwner) return;
    const ASalonPawn* Player = Cast<ASalonPawn>(PlayerOwner->GetPawn());
    if (!Player || Player->bInStudio) return;

    const float W = Canvas->SizeX;
    const float H = Canvas->SizeY;
    const float S = FMath::Min(W / 1280.f, H / 720.f);
    const float CX = 0.5f * W;
    const float CY = 0.5f * H;
    const FLinearColor Plum(.024f, .006f, .026f, .91f);
    const FLinearColor Rose(1.f, .10f, .34f);
    const FLinearColor Gold(1.f, .66f, .29f);
    const FLinearColor Cream(1.f, .91f, .81f);
    const FLinearColor Mist(.78f, .69f, .8f);
    UFont* Font = GEngine->GetMediumFont();

    auto Label = [this, Font, S](const FString& Value, float X, float Y, FLinearColor Color,
                                 float Scale = 1.f, bool bCenter = false)
    {
        float TW, TH;
        GetTextSize(Value, TW, TH, Font, Scale * S);
        DrawText(Value, Color, bCenter ? X - TW * .5f : X, Y - TH * .5f, Font, Scale * S);
    };
    auto Tag = [this, &Label, S, Plum, Font](const FString& Text, float X, float Y, FLinearColor Color, float Scale)
    {
        float TW, TH;
        GetTextSize(Text, TW, TH, Font, S * Scale);
        DrawRect(Plum, X - TW * .5f - 13*S, Y - TH * .5f - 8*S, TW + 26*S, TH + 16*S);
        DrawRect(Color, X - TW * .5f - 13*S, Y + TH * .5f + 6*S, TW + 26*S, 2*S);
        Label(Text, X, Y, Color, Scale, true);
    };

    if (!Player->bModelReady)
    {
        DrawRect(Plum, 0, 0, W, H);
        Label(TEXT("OCEAN DRIVE"), CX, CY - 64*S, Gold, 2.f, true);
        Label(TEXT("The salon assets are missing or invalid. Run BuildSalon.cmd from the project folder."), CX, CY, Cream, 1.15f, true);
        Label(TEXT("E   Open the styling studio       /       F12   Exit"), CX, CY + 60*S, Rose, 1.f, true);
        return;
    }

    if (Player->bDirectory && !Player->Stations.IsEmpty())
    {
        DrawRect(FLinearColor(.01f, .004f, .015f, .66f), 0, 0, W, H);
        const float Row = FMath::Min(34.f, 478.f / Player->Stations.Num()) * S;
        const float PanelHeight = Player->Stations.Num() * Row + 138.f * S;
        const float Left = CX - 247*S;
        const float Top = CY - .5f * PanelHeight;
        DrawRect(Plum, Left, Top, 494*S, PanelHeight);
        DrawRect(Rose, Left, Top, 494*S, 3*S);
        Label(TEXT("FLOOR GUIDE"), Left + 27*S, Top + 36*S, Gold, 1.6f);
        for (int32 I = 0; I < Player->Stations.Num(); ++I)
        {
            const FSalonStation& Station = Player->Stations[I];
            const float Y = Top + 78*S + Row * I;
            const bool bChosen = I == Player->Waypoint;
            if (bChosen) DrawRect(Rose, Left + 15*S, Y - .5f * Row, 464*S, Row);
            Label(Station.Title, Left + 29*S, Y, bChosen ? Plum : Cream, 1.f);
            const double Meters = FVector::Dist2D(Station.Position, Player->Feet) * .01;
            Label(FString::Printf(TEXT("%.1f m"), Meters), Left + 401*S, Y, bChosen ? Plum : Gold, .95f);
        }
        Label(TEXT("Up / down    Choose       E / A    Guide me"), Left + 27*S, Top + PanelHeight - 45*S, Cream, .96f);
        Label(TEXT("Backspace / B    Clear route"), Left + 27*S, Top + PanelHeight - 22*S, Mist, .90f);
        return;
    }

    if (Player->bShowGuide)
    {
        DrawRect(Plum, 25*S, 23*S, 235*S, 56*S);
        DrawRect(Rose, 25*S, 23*S, 4*S, 56*S);
        Label(TEXT("GTA SALON"), 42*S, 41*S, Gold, 1.3f);
        Label(TEXT("O C E A N   D R I V E"), 42*S, 64*S, Cream, .85f);
        DrawRect(Plum, 25*S, H - 96*S, 414*S, 73*S);
        Label(TEXT("WASD    Walk       Mouse    Look       Shift    Brisk walk"), 39*S, H - 80*S, Cream, .93f);
        Label(TEXT("Tab    Floor guide      L    Lighting      K    Briefs      R    Runway"), 39*S, H - 58*S, Cream, .85f);
        Label(TEXT("Home    Entrance       F1    Hide guide       F12    Quit"), 39*S, H - 37*S, Mist, .9f);
    }

    if (Player->Stations.IsValidIndex(Player->Waypoint))
    {
        const FSalonStation& Destination = Player->Stations[Player->Waypoint];
        const FVector Offset = Destination.Position - Player->Feet;
        const double Yaw = FRotator::NormalizeAxis(Offset.Rotation().Yaw - Player->View.Yaw);
        const TCHAR* Arrow = Yaw < -18. ? TEXT("LEFT") : Yaw > 18. ? TEXT("RIGHT") : TEXT("AHEAD");
        const FString Route = FString::Printf(TEXT("%s    /    %s    /    %.1f m"),
            Arrow, *Destination.Title, Offset.Size2D() / 100.);
        Tag(Route, CX, 50*S, Gold, 1.1f);
    }

    // Draw near labels first. Preserve the central reticle and avoid overlaps.
    TArray<int32> Order;
    for (int32 I = 0; I < Player->Stations.Num(); ++I) Order.Add(I);
    Order.Sort([Player](int32 A, int32 B) {
        return FVector::DistSquared2D(Player->Stations[A].Position, Player->Feet) <
               FVector::DistSquared2D(Player->Stations[B].Position, Player->Feet);
    });
    TArray<FVector2D> Used;
    for (int32 Index : Order)
    {
        const FSalonStation& Item = Player->Stations[Index];
        const bool bFocus = Index == Player->Nearest || Index == Player->Waypoint;
        if (!bFocus && (!Player->bShowGuide || FVector::Dist2D(Item.Position, Player->Feet) > 900)) continue;
        FVector2D Pos;
        const FVector Sign(Item.Position.X, Item.Position.Y, FMath::Max(202., Item.Position.Z + 23.));
        if (!PlayerOwner->ProjectWorldLocationToScreen(Sign, Pos, true)) continue;
        if (Pos.X < 103*S || Pos.X > W - 103*S || Pos.Y < 110*S || Pos.Y > H - 141*S) continue;
        if (Used.ContainsByPredicate([Pos, S](const FVector2D& Other) {
            return FMath::Abs(Pos.X - Other.X) < 180*S && FMath::Abs(Pos.Y - Other.Y) < 60*S;
        })) continue;
        const FLinearColor Color = bFocus ? Gold : Cream;
        Tag(Item.Title, Pos.X, Pos.Y, Color, bFocus ? 1.14f : .96f);
        DrawLine(Pos.X, Pos.Y + 15*S, Pos.X, Pos.Y + 35*S, Color, S);
        DrawRect(Color, Pos.X - 3*S, Pos.Y + 35*S, 6*S, 6*S);
        Used.Add(Pos);
    }
    if (Player->bShowGuide || Player->Nearest != INDEX_NONE)
    {
        DrawRect(Plum, CX - 3*S, CY - 3*S, 6*S, 6*S);
        DrawRect(Player->Nearest == INDEX_NONE ? Cream : Gold, CX - 2*S, CY - 2*S, 4*S, 4*S);
    }
    if (Player->NoticeLeft > 0) Tag(Player->Message, CX, H - 135*S, Cream, 1.f);
    else if (Player->Stations.IsValidIndex(Player->Nearest))
    {
        const FString Hint = FString::Printf(TEXT("[ E / A ]    %s"), *Player->Stations[Player->Nearest].Title);
        Tag(Hint, CX, H - 136*S, Gold, 1.4f);
        if (Player->bShowGuide)
            Label(TEXT("F    Open in default browser"), CX, H - 98*S, Cream, .92f, true);
    }
}
