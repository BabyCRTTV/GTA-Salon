#include "SalonGame.h"

#include "Camera/CameraComponent.h"
#include "Components/PointLightComponent.h"
#include "Components/SceneComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Dom/JsonObject.h"
#include "Engine/Engine.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"
#include "GameFramework/PlayerStart.h"
#include "InputCoreTypes.h"
#include "Kismet/KismetSystemLibrary.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Materials/MaterialInterface.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

namespace SalonWalk
{
    constexpr double BodyRadius = 24.0;
    constexpr double EyeHeight = 162.0;
    constexpr double Reach = 218.0;

    FVector VectorAt(const TArray<TSharedPtr<FJsonValue>>& Array, int32 I = 0)
    {
        if (Array.Num() < I + 3) return FVector::ZeroVector;
        return FVector(Array[I]->AsNumber(), Array[I + 1]->AsNumber(), Array[I + 2]->AsNumber());
    }

    double Stick(float Value)
    {
        constexpr double Deadzone = 0.17;
        return FMath::Sign(static_cast<double>(Value))
            * FMath::Max(0.0, (FMath::Abs(static_cast<double>(Value)) - Deadzone) / (1.0 - Deadzone));
    }
}

ASalonGameMode::ASalonGameMode()
{
    DefaultPawnClass = ASalonPawn::StaticClass();
    HUDClass = ASalonHUD::StaticClass();
}

void ASalonGameMode::InitGame(const FString& MapName, const FString& Options, FString& ErrorMessage)
{
    Super::InitGame(MapName, Options, ErrorMessage);
    // The engine Entry map is blank, so supply a start before the first login.
    if (GetWorld())
    {
        GetWorld()->SpawnActor<APlayerStart>(FVector::ZeroVector, FRotator::ZeroRotator);
    }
}

ASalonPawn::ASalonPawn()
{
    PrimaryActorTick.bCanEverTick = true;
    SpawnCollisionHandlingMethod = ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
    SetRootComponent(CreateDefaultSubobject<USceneComponent>(TEXT("CameraRig")));
    Camera = CreateDefaultSubobject<UCameraComponent>(TEXT("Eyes"));
    Camera->SetupAttachment(GetRootComponent());
    Camera->SetRelativeLocation(FVector(0, 0, SalonWalk::EyeHeight));
    Camera->SetFieldOfView(87.f);
    Camera->bUsePawnControlRotation = false;

    // The room and gallery wall stay fixed while the camera rig moves.
    Room = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("SunsetStudio"));
    Room->SetupAttachment(GetRootComponent());
    Room->SetAbsolute(true, true, true);
    Room->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Display = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("RunwayDisplay"));
    Display->SetupAttachment(GetRootComponent());
    Display->SetAbsolute(true, true, true);
    Display->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Display->SetCastShadow(false);
    Display->SetVisibility(false);
}

void ASalonPawn::BeginPlay()
{
    Super::BeginPlay();
    FPostProcessSettings& P = Camera->PostProcessSettings;
    P.bOverride_AutoExposureMethod = true;
    P.AutoExposureMethod = AEM_Manual;
    P.bOverride_AutoExposureApplyPhysicalCameraExposure = true;
    P.AutoExposureApplyPhysicalCameraExposure = false;
    P.bOverride_AutoExposureBias = true;
    P.AutoExposureBias = -1.0f;
    P.bOverride_BloomIntensity = true;
    P.BloomIntensity = 0.34f;
    P.bOverride_VignetteIntensity = true;
    P.VignetteIntensity = 0.23f;
    P.bOverride_MotionBlurAmount = true;
    P.MotionBlurAmount = 0.f;

    UStaticMesh* Mesh = LoadObject<UStaticMesh>(nullptr, TEXT("/Game/Salon/SM_Salon.SM_Salon"));
    Room->SetWorldTransform(FTransform::Identity);
    Room->SetStaticMesh(Mesh);
    bModelReady = LoadLayout() && Mesh != nullptr;
    if (!bModelReady)
        UE_LOG(LogTemp, Warning, TEXT("GTA Salon requires SM_Salon and Content/Salon/world.json. Run BuildSalon.cmd."));
    Feet = Entrance;
    SetActorLocation(Feet);
    // Broad, shadowless fill keeps the lounge readable without baked lighting.
    AddLight(FVector(0, -325, 295), FLinearColor(1.f, .53f, .30f), 2400.f, 1100.f);
    AddLight(FVector(0, 325, 295), FLinearColor(.50f, .42f, 1.f), 2100.f, 1100.f);
    FocusGame();
}

bool ASalonPawn::LoadLayout()
{
    FString Source;
    const FString File = FPaths::ProjectContentDir() / TEXT("Salon/world.json");
    if (!FFileHelper::LoadFileToString(Source, *File)) return false;
    TSharedPtr<FJsonObject> Layout;
    const auto Reader = TJsonReaderFactory<>::Create(Source);
    if (!FJsonSerializer::Deserialize(Reader, Layout) || !Layout.IsValid()) return false;

    Entrance = SalonWalk::VectorAt(Layout->GetArrayField(TEXT("spawn")));
    const TArray<TSharedPtr<FJsonValue>>* Items = nullptr;
    if (Layout->TryGetArrayField(TEXT("bounds"), Items) && Items->Num() == 4)
        Bounds = FBox2D(FVector2D((*Items)[0]->AsNumber(), (*Items)[1]->AsNumber()),
                        FVector2D((*Items)[2]->AsNumber(), (*Items)[3]->AsNumber()));

    for (const auto& Entry : Layout->GetArrayField(TEXT("stations")))
    {
        const auto Station = Entry->AsObject();
        if (!Station.IsValid()) continue;
        FSalonStation Data;
        Data.Id = Station->GetStringField(TEXT("id"));
        Data.Title = Station->GetStringField(TEXT("title"));
        Data.Position = SalonWalk::VectorAt(Station->GetArrayField(TEXT("position")));
        if (!Data.Id.IsEmpty()) Stations.Add(Data);
    }
    for (const auto& Entry : Layout->GetArrayField(TEXT("collisions")))
    {
        const auto& Box = Entry->AsArray();
        if (Box.Num() != 6) continue;
        const FVector Center = SalonWalk::VectorAt(Box);
        const FVector Half = SalonWalk::VectorAt(Box, 3).GetAbs() * 0.5;
        if (Center.Z + Half.Z <= Entrance.Z + 10 || Center.Z - Half.Z >= Entrance.Z + 180) continue;
        Obstacles.Emplace(FVector2D(Center - Half), FVector2D(Center + Half));
    }
    if (Layout->TryGetArrayField(TEXT("lights"), Items))
    {
        for (const auto& Entry : *Items)
        {
            const auto Light = Entry->AsObject();
            if (!Light.IsValid()) continue;
            const FVector RGB = SalonWalk::VectorAt(Light->GetArrayField(TEXT("color")));
            AddLight(SalonWalk::VectorAt(Light->GetArrayField(TEXT("position"))),
                     FLinearColor(RGB.X, RGB.Y, RGB.Z), Light->GetNumberField(TEXT("intensity")),
                     Light->GetNumberField(TEXT("radius")));
        }
    }
    const TSharedPtr<FJsonObject>* Wall = nullptr;
    if (Layout->TryGetObjectField(TEXT("display"), Wall) && Wall && Wall->IsValid())
    {
        const auto& Panel = **Wall;
        const FVector Point = SalonWalk::VectorAt(Panel.GetArrayField(TEXT("position")));
        const FRotator Facing(0, Panel.GetNumberField(TEXT("yaw")), 0);
        const double W = Panel.GetNumberField(TEXT("width")) / 100.0;
        const double H = Panel.GetNumberField(TEXT("height")) / 100.0;
        // Engine Plane local U follows +X and local V follows -Y.
        FMatrix Basis = FRotationMatrix::MakeFromXY(Facing.RotateVector(-FVector::RightVector), FVector::UpVector);
        Display->SetStaticMesh(LoadObject<UStaticMesh>(nullptr, TEXT("/Engine/BasicShapes/Plane.Plane")));
        Display->SetWorldTransform(FTransform(Basis.Rotator(), Point, FVector(W, H, 1)));
        UMaterialInterface* Material = LoadObject<UMaterialInterface>(nullptr, TEXT("/Game/Salon/M_Display.M_Display"));
        if (Material)
        {
            DisplayMaterial = UMaterialInstanceDynamic::Create(Material, this);
            Display->SetMaterial(0, DisplayMaterial);
        }
    }
    return Stations.Num() > 0 && CanStand(Entrance);
}

void ASalonPawn::AddLight(const FVector& Position, FLinearColor Color, float Lumens, float Radius)
{
    UPointLightComponent* Light = NewObject<UPointLightComponent>(this);
    Light->SetMobility(EComponentMobility::Movable);
    Light->SetWorldLocation(Position);
    Light->SetLightColor(Color);
    Light->SetIntensityUnits(ELightUnits::Lumens);
    Light->SetIntensity(Lumens);
    Light->SetAttenuationRadius(Radius);
    Light->SetSourceRadius(6.f);
    Light->SetCastShadows(false);
    Light->RegisterComponent();
    SceneLights.Add(Light);
    OriginalColors.Add(Color);
}

void ASalonPawn::ChangeLighting()
{
    Lighting = (Lighting + 1) % 3;
    for (int32 I = 0; I < SceneLights.Num(); ++I)
    {
        const FLinearColor Neon = I % 2 ? FLinearColor(.18f,.38f,1.f) : FLinearColor(1.f,.08f,.48f);
        const FLinearColor Warm = FLinearColor(1.f,.55f,.30f);
        SceneLights[I]->SetLightColor(Lighting == 0 ? OriginalColors[I] : Lighting == 1 ? Neon : Warm);
    }
    Notice(Lighting == 0 ? TEXT("Studio lights") : Lighting == 1 ? TEXT("Neon night") : TEXT("Golden glow"));
}

bool ASalonPawn::CanStand(const FVector& Point) const
{
    const FVector2D P(Point);
    constexpr double R = SalonWalk::BodyRadius;
    if (P.X < Bounds.Min.X + R || P.X > Bounds.Max.X - R ||
        P.Y < Bounds.Min.Y + R || P.Y > Bounds.Max.Y - R) return false;
    for (const FBox2D& Box : Obstacles)
    {
        const double DX = P.X - FMath::Clamp(P.X, Box.Min.X, Box.Max.X);
        const double DY = P.Y - FMath::Clamp(P.Y, Box.Min.Y, Box.Max.Y);
        if (DX * DX + DY * DY < R * R) return false;
    }
    return true;
}

void ASalonPawn::Walk(const FVector& Delta)
{
    // Substep short distances and resolve axes separately so diagonals slide along counters.
    const int32 Count = FMath::Max(1, FMath::CeilToInt(Delta.Size() / 8.0));
    const FVector D = Delta / Count;
    for (int32 I = 0; I < Count; ++I)
    {
        if (CanStand(Feet + FVector(D.X, 0, 0))) Feet.X += D.X;
        if (CanStand(Feet + FVector(0, D.Y, 0))) Feet.Y += D.Y;
    }
    SetActorLocation(Feet);
}

void ASalonPawn::UpdateSelection()
{
    Nearest = INDEX_NONE;
    double Best = MAX_dbl;
    const FVector Forward = FRotator(0, View.Yaw, 0).Vector();
    for (int32 I = 0; I < Stations.Num(); ++I)
    {
        const FVector Delta = Stations[I].Position - Feet;
        const double Dist = Delta.Size2D();
        const double Facing = FVector::DotProduct(Delta.GetSafeNormal2D(), Forward);
        if (Dist > SalonWalk::Reach || (Dist > 85 && Facing < 0.22)) continue;
        const double Score = Dist - Facing * 90.0;
        if (Score < Best) { Best = Score; Nearest = I; }
    }
}

void ASalonPawn::Notice(const FString& Text)
{
    Message = Text;
    NoticeLeft = 3.1f;
}

void ASalonPawn::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);
    APlayerController* PC = Cast<APlayerController>(GetController());
    if (!PC || !PC->IsLocalController()) return;
    auto Press = [PC](const FKey& Key) { return PC->WasInputKeyJustPressed(Key); };
    auto KeyValue = [PC](const FKey& Key) { return PC->IsInputKeyDown(Key) ? 1.0 : 0.0; };
    auto Axis = [PC](const FKey& Key) { return SalonWalk::Stick(PC->GetInputAnalogKeyState(Key)); };
    if (bInStudio)
    {
        if (Press(EKeys::F10) || Press(EKeys::Gamepad_FaceButton_Right)) HideBrowser();
        return;
    }
    const float DT = FMath::Min(.10f, DeltaSeconds);
    NoticeLeft = FMath::Max(0.f, NoticeLeft - DT);
    if (Press(EKeys::F12) || Press(EKeys::Gamepad_Special_Right))
    {
        UKismetSystemLibrary::QuitGame(this, PC, EQuitPreference::Quit, false);
        return;
    }
    if (Press(EKeys::F1) || Press(EKeys::Gamepad_Special_Left)) bShowGuide = !bShowGuide;
    if (Press(EKeys::L) || Press(EKeys::Gamepad_FaceButton_Top)) ChangeLighting();
    if (Press(EKeys::Home))
    {
        Feet = Entrance;
        SetActorLocation(Feet);
        View = FRotator::ZeroRotator;
    }
    if (Press(EKeys::Tab) || Press(EKeys::M) || Press(EKeys::Gamepad_FaceButton_Left))
    {
        bDirectory = !bDirectory;
        if (bDirectory && Waypoint == INDEX_NONE && !Stations.IsEmpty()) Waypoint = 0;
    }
    if (bDirectory && !Stations.IsEmpty())
    {
        const bool Next = Press(EKeys::Down) || Press(EKeys::S) || Press(EKeys::Gamepad_DPad_Down);
        const bool Prev = Press(EKeys::Up) || Press(EKeys::W) || Press(EKeys::Gamepad_DPad_Up);
        if (Next || Prev) Waypoint = (Waypoint + (Next ? 1 : -1) + Stations.Num()) % Stations.Num();
        if (Press(EKeys::Enter) || Press(EKeys::E) || Press(EKeys::Gamepad_FaceButton_Bottom))
        {
            bDirectory = false;
            View = FRotator(0, (Stations[Waypoint].Position - Feet).Rotation().Yaw, 0);
            Camera->SetWorldRotation(View);
        }
        if (Press(EKeys::BackSpace) || Press(EKeys::Gamepad_FaceButton_Right))
        {
            bDirectory = false;
            Waypoint = INDEX_NONE;
        }
        return;
    }
    double MX = 0, MY = 0;
    PC->GetInputMouseDelta(MX, MY);
    View.Yaw = FRotator::NormalizeAxis(View.Yaw + MX * .15
        + (Axis(EKeys::Gamepad_RightX) + KeyValue(EKeys::Right) - KeyValue(EKeys::Left)) * 120 * DT);
    View.Pitch = FMath::Clamp(View.Pitch + MY * .15
        + (Axis(EKeys::Gamepad_RightY) + KeyValue(EKeys::Up) - KeyValue(EKeys::Down)) * 85 * DT, -72., 72.);
    Camera->SetWorldRotation(View);
    if (!bModelReady)
    {
        if (Press(EKeys::E)) OpenStation(TEXT("Character"));
        return;
    }
    const FVector Input(KeyValue(EKeys::W) - KeyValue(EKeys::S) + Axis(EKeys::Gamepad_LeftY),
                        KeyValue(EKeys::D) - KeyValue(EKeys::A) + Axis(EKeys::Gamepad_LeftX), 0);
    const double Speed = PC->IsInputKeyDown(EKeys::LeftShift) || PC->IsInputKeyDown(EKeys::Gamepad_LeftShoulder) ? 390. : 235.;
    Walk(FRotator(0, View.Yaw, 0).RotateVector(Input.GetClampedToMaxSize(1.) * Speed * DT));
    UpdateSelection();
    if (Press(EKeys::R)) OpenStation(TEXT("run"));
    else if (Press(EKeys::K)) OpenStation(TEXT("deck"));
    else if (Press(EKeys::E) || Press(EKeys::LeftMouseButton) || Press(EKeys::Gamepad_FaceButton_Bottom) || Press(EKeys::F))
    {
        if (Stations.IsValidIndex(Nearest))
        {
            if (Waypoint == Nearest) Waypoint = INDEX_NONE;
            OpenStation(Stations[Nearest].Id, Press(EKeys::F));
        }
        else Notice(TEXT("Walk up to a station or press Tab for directions."));
    }
}
