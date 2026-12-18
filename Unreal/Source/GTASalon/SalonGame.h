#pragma once

#include "CoreMinimal.h"
#include "Math/Box2D.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/HUD.h"
#include "GameFramework/Pawn.h"
#include "SalonGame.generated.h"

class ASalonPawn;
class SWebBrowserView;
class SWidget;
class UCameraComponent;
class UMaterialInstanceDynamic;
class UPointLightComponent;
class UStaticMeshComponent;
class UTexture2D;

UCLASS()
class GTASALON_API ASalonGameMode : public AGameModeBase
{
    GENERATED_BODY()

public:
    ASalonGameMode();
    virtual void InitGame(const FString& MapName, const FString& Options, FString& ErrorMessage) override;
};

struct FSalonStation
{
    FString Id;
    FString Title;
    FVector Position = FVector::ZeroVector;
};

// This is the only UObject exposed to the salon page. It accepts one fixed-size
// pixel buffer per request. It has no file, console, command or navigation API.
UCLASS()
class GTASALON_API USalonScreen : public UObject
{
    GENERATED_BODY()

public:
    TWeakObjectPtr<ASalonPawn> OwnerPawn;
    bool bWaitingForPixels = false;

    UFUNCTION()
    void Submit(const FString& Pixels);
};

UCLASS()
class GTASALON_API ASalonPawn : public APawn
{
    GENERATED_BODY()

public:
    ASalonPawn();
    virtual void BeginPlay() override;
    virtual void Tick(float DeltaSeconds) override;
    virtual void EndPlay(const EEndPlayReason::Type EndPlayReason) override;

    void SetPreview(const TArray<uint8>& Pixels);

private:
    friend class ASalonHUD;

    UPROPERTY()
    TObjectPtr<UCameraComponent> Camera;

    UPROPERTY()
    TObjectPtr<UStaticMeshComponent> Room;

    UPROPERTY()
    TObjectPtr<UStaticMeshComponent> Display;

    UPROPERTY()
    TObjectPtr<UMaterialInstanceDynamic> DisplayMaterial;

    UPROPERTY()
    TObjectPtr<UTexture2D> Preview;

    UPROPERTY()
    TObjectPtr<USalonScreen> ScreenBridge;

    UPROPERTY()
    TArray<TObjectPtr<UPointLightComponent>> SceneLights;

    TArray<FLinearColor> OriginalColors;
    TArray<FSalonStation> Stations;
    TArray<FBox2D> Obstacles;
    FBox2D Bounds = FBox2D(FVector2D(-900, -700), FVector2D(900, 700));
    FVector Entrance = FVector::ZeroVector;
    FVector Feet = FVector::ZeroVector;
    FRotator View = FRotator::ZeroRotator;
    FString Message;
    FString LastURL;
    float NoticeLeft = 0.f;
    int32 Nearest = INDEX_NONE;
    int32 Waypoint = INDEX_NONE;
    int32 Lighting = 0;
    bool bInStudio = false;
    bool bShowGuide = true;
    bool bDirectory = false;
    bool bModelReady = false;
    bool bBound = false;
    TSharedPtr<SWidget> StudioWidget;
    TSharedPtr<SWebBrowserView> Browser;

    bool LoadLayout();
    void AddLight(const FVector& Position, FLinearColor Color, float Lumens, float Radius);
    void ChangeLighting();
    void Walk(const FVector& Delta);
    bool CanStand(const FVector& Point) const;
    void UpdateSelection();
    void Notice(const FString& Text);
    void OpenStation(const FString& Id, bool bExternal = false);
    void ShowBrowser();
    void HideBrowser();
    void ReadPrint();
    void FocusGame();
};

UCLASS()
class GTASALON_API ASalonHUD : public AHUD
{
    GENERATED_BODY()

public:
    virtual void DrawHUD() override;
};
