#include "SalonGame.h"

#include "Components/StaticMeshComponent.h"
#include "Engine/GameViewportClient.h"
#include "Engine/Texture2D.h"
#include "Engine/World.h"
#include "Framework/Application/SlateApplication.h"
#include "GameFramework/PlayerController.h"
#include "GenericPlatform/GenericPlatformHttp.h"
#include "HAL/FileManager.h"
#include "HAL/PlatformProcess.h"
#include "IWebBrowserSingleton.h"
#include "IWebBrowserWindow.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Misc/Base64.h"
#include "Misc/Paths.h"
#include "SWebBrowserView.h"
#include "Styling/CoreStyle.h"
#include "WebBrowserModule.h"
#include "Widgets/Input/SButton.h"
#include "Widgets/Layout/SBorder.h"
#include "Widgets/SBoxPanel.h"
#include "Widgets/Text/STextBlock.h"

namespace SalonStudio
{
    constexpr int32 Width = 480;
    constexpr int32 Height = 600;
    constexpr int32 ByteCount = Width * Height * 4;
    const FString Home = TEXT("https://babycrttv.github.io/GTA-Salon/");

    // Restrict the web view to this exact application. The platform browser
    // fallback is an explicit user gesture and opens a fixed destination.
    bool IsStudioPage(const FString& URL)
    {
        return URL == Home || URL.StartsWith(Home + TEXT("?")) || URL.StartsWith(Home + TEXT("#"));
    }

    FString URLFor(const FString& Id)
    {
        return Home + TEXT("?station=") + FGenericPlatformHttp::UrlEncode(Id) + TEXT("&from=unreal");
    }
}

void ASalonPawn::FocusGame()
{
    if (APlayerController* PC = Cast<APlayerController>(GetController()))
    {
        PC->SetShowMouseCursor(false);
        PC->SetInputMode(FInputModeGameOnly());
    }
}

void ASalonPawn::OpenStation(const FString& Id, bool bExternal)
{
    LastURL = SalonStudio::URLFor(Id);
    if (bExternal || !IWebBrowserModule::Get().IsWebModuleAvailable())
    {
        FPlatformProcess::LaunchURL(*LastURL, nullptr, nullptr);
        Notice(TEXT("Opening the studio in your default browser"));
        return;
    }
    UGameViewportClient* Viewport = GetWorld()->GetGameViewport();
    if (!Viewport) return;

    if (!Browser.IsValid())
    {
        IWebBrowserSingleton* EngineBrowser = IWebBrowserModule::Get().GetSingleton();
        if (!EngineBrowser)
        {
            OpenStation(Id, true);
            return;
        }
        // A stable context and disk directory keep IndexedDB separate from
        // generic browser widgets in the editor. Keep this name across releases.
        FBrowserContextSettings Profile(TEXT("GTASalonPersistent"));
        Profile.bPersistSessionCookies = false;
        Profile.CookieStorageLocation = FPaths::ConvertRelativePathToFull(
            EngineBrowser->ApplicationCacheDir() / TEXT("GTASalon"));
        IFileManager::Get().MakeDirectory(*Profile.CookieStorageLocation, true);

        Browser = SNew(SWebBrowserView, TSharedPtr<IWebBrowserWindow>())
            .ContextSettings(TOptional<FBrowserContextSettings>(Profile))
            .InitialURL(LastURL)
            .BrowserFrameRate(60)
            .ShowErrorMessage(true)
            .SupportsTransparency(false)
            .OnBeforeNavigation_Lambda([](const FString& URL, const FWebNavigationRequest&) {
                return URL != TEXT("about:blank") && !SalonStudio::IsStudioPage(URL);
            })
            .OnBeforePopup_Lambda([](const FString&, const FString&) { return true; });

        ScreenBridge = NewObject<USalonScreen>(this);
        ScreenBridge->OwnerPawn = this;
        TWeakObjectPtr<ASalonPawn> WeakSelf(this);
        StudioWidget = SNew(SVerticalBox)
            + SVerticalBox::Slot().AutoHeight()
            [
                SNew(SBorder)
                .BorderImage(FCoreStyle::Get().GetBrush(TEXT("WhiteBrush")))
                .BorderBackgroundColor(FLinearColor(.05f,.014f,.044f,1.f))
                .Padding(FMargin(12,7))
                [
                    SNew(SHorizontalBox)
                    + SHorizontalBox::Slot().FillWidth(1.f).VAlign(VAlign_Center)
                    [
                        SNew(STextBlock)
                        .ColorAndOpacity(FLinearColor(1.f,.76f,.42f))
                        .Text(FText::FromString(TEXT("GTA SALON    /    OCEAN DRIVE")))
                    ]
                    + SHorizontalBox::Slot().AutoWidth().Padding(4,0)
                    [
                        SNew(SButton)
                        .Text(FText::FromString(TEXT("Reload")))
                        .OnClicked_Lambda([WeakSelf]() {
                            if (WeakSelf.IsValid() && WeakSelf->Browser.IsValid())
                                WeakSelf->Browser->LoadURL(WeakSelf->LastURL);
                            return FReply::Handled();
                        })
                    ]
                    + SHorizontalBox::Slot().AutoWidth().Padding(4,0)
                    [
                        SNew(SButton)
                        .Text(FText::FromString(TEXT("Open in browser")))
                        .ToolTipText(FText::FromString(TEXT("Your external browser uses its own saved looks.")))
                        .OnClicked_Lambda([WeakSelf]() {
                            if (WeakSelf.IsValid()) FPlatformProcess::LaunchURL(*WeakSelf->LastURL, nullptr, nullptr);
                            return FReply::Handled();
                        })
                    ]
                    + SHorizontalBox::Slot().AutoWidth().Padding(4,0)
                    [
                        SNew(SButton)
                        .ButtonColorAndOpacity(FLinearColor(1.f,.33f,.52f))
                        .Text(FText::FromString(TEXT("Return to salon")))
                        .OnClicked_Lambda([WeakSelf]() {
                            if (WeakSelf.IsValid()) WeakSelf->HideBrowser();
                            return FReply::Handled();
                        })
                    ]
                ]
            ]
            + SVerticalBox::Slot().FillHeight(1.f)[Browser.ToSharedRef()];
        Viewport->AddViewportWidgetContent(StudioWidget.ToSharedRef(), 30);
    }
    else if (Browser->IsLoaded() && SalonStudio::IsStudioPage(Browser->GetUrl()))
    {
        // URL encoding makes apostrophes, quotes and non-ASCII station names safe.
        const FString Encoded = FGenericPlatformHttp::UrlEncode(Id);
        Browser->ExecuteJavascript(FString::Printf(
            TEXT("if(typeof window.salonVisit==='function'){window.salonVisit(decodeURIComponent(\"%s\"))}else{location.href=\"%s\"}"),
            *Encoded, *LastURL));
    }
    else Browser->LoadURL(LastURL);

    ShowBrowser();
}

void ASalonPawn::ShowBrowser()
{
    StudioWidget->SetVisibility(EVisibility::Visible);
    bInStudio = true;
    if (APlayerController* PC = Cast<APlayerController>(GetController()))
    {
        FInputModeGameAndUI Mode;
        Mode.SetLockMouseToViewportBehavior(EMouseLockMode::DoNotLock);
        Mode.SetHideCursorDuringCapture(false);
        Mode.SetWidgetToFocus(Browser);
        PC->SetInputMode(Mode);
        PC->SetShowMouseCursor(true);
    }
}

void ASalonPawn::HideBrowser()
{
    if (!bInStudio) return;
    ReadPrint();
    StudioWidget->SetVisibility(EVisibility::Collapsed);
    bInStudio = false;
    FocusGame();
}

void ASalonPawn::ReadPrint()
{
    if (!DisplayMaterial || !Browser.IsValid() || !ScreenBridge ||
        !Browser->IsLoaded() || !SalonStudio::IsStudioPage(Browser->GetUrl())) return;

    if (!bBound)
    {
        Browser->BindUObject(TEXT("salonwall"), ScreenBridge, true);
        bBound = true;
    }
    ScreenBridge->bWaitingForPixels = true;
    // Read only the latest existing Runway record. Do not change or promote
    // anything. The original full-resolution file stays inside IndexedDB.
    Browser->ExecuteJavascript(TEXT(R"JS(
        (async()=>{
            if(location.origin!=="https://babycrttv.github.io" ||
               location.pathname!=="/GTA-Salon/" || typeof all!=="function")return;
            const latest=(await all('run')).sort((a,b)=>b.date-a.date)[0];
            const c=document.createElement('canvas');
            c.width=480;c.height=600;
            const ctx=c.getContext('2d');
            ctx.fillStyle='#271226';ctx.fillRect(0,0,480,600);
            if(latest?.image){
                const pic=await createImageBitmap(latest.image);
                const k=Math.min(480/pic.width,600/pic.height);
                const w=k*pic.width,h=k*pic.height;
                ctx.drawImage(pic,(480-w)/2,(600-h)/2,w,h);
                pic.close();
            }
            const bytes=ctx.getImageData(0,0,480,600).data;
            let src='';
            for(let i=0;i<bytes.length;i+=8192)src+=String.fromCharCode(...bytes.subarray(i,i+8192));
            for(let i=0;i<12&&!window.ue?.salonwall;i++)await new Promise(r=>setTimeout(r,50));
            if(window.ue?.salonwall)window.ue.salonwall.submit(latest?.image?btoa(src):'');
        })().catch(()=>{})
    )JS"));
}

void USalonScreen::Submit(const FString& Pixels)
{
    if (!bWaitingForPixels || !OwnerPawn.IsValid()) return;
    bWaitingForPixels = false;
    TArray<uint8> Buffer;
    if (Pixels.IsEmpty()) OwnerPawn->SetPreview(Buffer);
    else if (Pixels.Len() == ((SalonStudio::ByteCount + 2) / 3) * 4 &&
             FBase64::Decode(Pixels, Buffer) && Buffer.Num() == SalonStudio::ByteCount)
        OwnerPawn->SetPreview(Buffer);
}

void ASalonPawn::SetPreview(const TArray<uint8>& Pixels)
{
    if (!DisplayMaterial) return;
    if (Pixels.Num() != SalonStudio::ByteCount)
    {
        Display->SetVisibility(false);
        return;
    }
    Preview = UTexture2D::CreateTransient(SalonStudio::Width, SalonStudio::Height, PF_R8G8B8A8);
    if (!Preview) return;
    Preview->SRGB = true;
    Preview->NeverStream = true;
    auto& Data = Preview->GetPlatformData()->Mips[0].BulkData;
    void* Target = Data.Lock(LOCK_READ_WRITE);
    FMemory::Memcpy(Target, Pixels.GetData(), Pixels.Num());
    Data.Unlock();
    Preview->UpdateResource();
    DisplayMaterial->SetTextureParameterValue(TEXT("Portrait"), Preview);
    Display->SetVisibility(true);
}

void ASalonPawn::EndPlay(const EEndPlayReason::Type EndPlayReason)
{
    if (StudioWidget.IsValid())
    {
        if (UGameViewportClient* Viewport = GetWorld()->GetGameViewport())
            Viewport->RemoveViewportWidgetContent(StudioWidget.ToSharedRef());
        StudioWidget.Reset();
    }
    if (ScreenBridge) ScreenBridge->OwnerPawn.Reset();
    if (Browser.IsValid())
    {
        if (bBound) Browser->UnbindUObject(TEXT("salonwall"), ScreenBridge, true);
        Browser.Reset();
    }
    Super::EndPlay(EndPlayReason);
}
