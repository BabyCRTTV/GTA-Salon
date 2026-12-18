using UnrealBuildTool;

public class GTASalon : ModuleRules
{
    public GTASalon(ReadOnlyTargetRules target) : base(target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
        PublicDependencyModuleNames.AddRange(new[] { "Core", "CoreUObject", "Engine", "InputCore" });
        PrivateDependencyModuleNames.AddRange(new[] { "Json", "Slate", "SlateCore", "WebBrowser", "HTTP" });
        RuntimeDependencies.Add("$(ProjectDir)/Content/Salon/world.json", StagedFileType.UFS);
    }
}
