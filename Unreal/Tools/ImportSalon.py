"""Build editor assets for GTA Salon, or validate the Blender export in standalone Python."""

import json
import math
import re
import sys
from pathlib import Path

try:
    import unreal as ue
except ImportError:
    ue = None

PACKAGE = "/Game/Salon"
MESH = "SM_Salon"


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def read_source(project):
    art = project / "SourceArt"
    fbx = art / "Salon.fbx"
    with fbx.open("rb") as stream:
        require(stream.read(18) == b"Kaydara FBX Binary", f"Expected binary Blender export in {fbx}")
    entries = json.loads((art / "materials.json").read_text(encoding="utf-8-sig"))
    require(isinstance(entries, list) and entries, "Empty material list")
    palette = {}
    for item in entries:
        name = item["name"]
        require(re.fullmatch(r"[A-Za-z0-9_]+", name), f"Invalid material name {name!r}")
        require(name.casefold() not in palette, f"Duplicate material name {name}")
        rgb = item["color"]
        require(len(rgb) == 3, f"Expected linear RGB for {name}")
        for v in [*rgb, item["metallic"], item["roughness"], item["emission"]]:
            require(math.isfinite(v) and v >= 0, f"Bad material value for {name}")
        require(item["metallic"] <= 1 and item["roughness"] <= 1, f"Out-of-range PBR value for {name}")
        palette[name.casefold()] = item
    bounds = art / "bounds.json"
    expected = json.loads(bounds.read_text(encoding="utf-8-sig")) if bounds.exists() else None
    if expected is not None:
        require(len(expected) == 2 and all(len(v) == 3 for v in expected), "Expected two bounds vectors")
        check_bounds(expected, None)
    return fbx, palette, expected


def check_bounds(bounds, expected):
    low, high = bounds
    # Backdrop geometry can extend well beyond the walls. Check containment,
    # then compare with export bounds whenever those were supplied by Blender.
    for axis, limit in enumerate([890, 690]):
        require(low[axis] <= -limit and high[axis] >= limit, f"Unexpected room XY bounds (cm): {bounds}")
    require(low[2] <= 5 and high[2] >= 485, f"Unexpected salon height (cm): {bounds}")
    require(max(abs(x) for v in bounds for x in v) < 100000,
            f"Check centimetre conversion. Model appears too large: {bounds}")
    if expected is not None:
        for measured, reference in zip(bounds, expected):
            require(all(math.isclose(x, y, rel_tol=1e-4, abs_tol=2.0) for x, y in zip(measured, reference)),
                    f"Check FBX scale, orientation and origin. Expected {expected}, got {bounds} cm")


def set_fields(obj, **values):
    for prop, val in values.items():
        obj.set_editor_property(prop, val)
    return obj


def resolve_slot(slot, palette):
    # UE can rename an exposed slot during reimport. The imported name keeps
    # the FBX identity even if a material instance has already been assigned.
    names = [str(slot.get_editor_property(p)) for p in ("imported_material_slot_name", "material_slot_name")]
    for name in names:
        candidate = name.split("::")[-1].casefold()
        if candidate in palette:
            return palette[candidate]
    raise RuntimeError(f"Unknown Blender material slot {names}. Check SourceArt/materials.json")


def import_model(tools, fbx):
    ui = set_fields(ue.FbxImportUI(),
                    automated_import_should_detect_type=False,
                    mesh_type_to_import=ue.FBXImportType.FBXIT_STATIC_MESH,
                    import_mesh=True, import_as_skeletal=False, import_materials=False,
                    import_textures=False, import_animations=False, override_full_name=True,
                    reset_to_fbx_on_material_conflict=True)
    # Blender has already baked the floor at z=0 and rotated +Y to +X.
    # Preserve the FBX basis and let FFbx apply its Y handedness reflection.
    set_fields(ui.get_editor_property("static_mesh_import_data"),
               import_translation=ue.Vector(0, 0, 0), import_rotation=ue.Rotator(0, 0, 0),
               import_uniform_scale=1.0, convert_scene=False, convert_scene_unit=True,
               force_front_x_axis=False, combine_meshes=True, transform_vertex_to_absolute=True,
               bake_pivot_in_vertex=False, auto_generate_collision=False,
               generate_lightmap_u_vs=False, remove_degenerates=True, build_nanite=False,
               normal_import_method=ue.FBXNormalImportMethod.FBXNIM_IMPORT_NORMALS)
    task = set_fields(ue.AssetImportTask(), automated=True, replace_existing=True,
                      replace_existing_settings=True, save=False,
                      filename=fbx.as_posix(), destination_path=PACKAGE, destination_name=MESH,
                      factory=ue.FbxFactory(), options=ui)
    tools.import_asset_tasks([task])
    meshes = [obj for obj in task.get_objects() if isinstance(obj, ue.StaticMesh)]
    require(len(meshes) == 1, f"Expected one static mesh, received {len(meshes)}. See LogFbx")
    mesh = meshes[0]
    require(mesh.get_path_name() == f"{PACKAGE}/{MESH}.{MESH}",
            f"Unexpected asset name {mesh.get_path_name()}. Check Interchange.FeatureFlags.Import.FBX")
    require(mesh.get_num_triangles(0) > 0, "Empty LOD 0")
    return mesh


def read_mesh_bounds(mesh):
    box = mesh.get_bounding_box()
    return [[v.x, v.y, v.z] for v in (box.min, box.max)]


class StudioAssets:
    def __init__(self):
        self.assets = ue.get_editor_subsystem(ue.EditorAssetSubsystem)
        self.tools = ue.AssetToolsHelpers.get_asset_tools()
        self.edit = ue.MaterialEditingLibrary

    def get_or_create(self, name, cls, factory):
        path = f"{PACKAGE}/{name}"
        if self.assets.does_asset_exist(path):
            obj = self.assets.load_asset(path)
        else:
            obj = self.tools.create_asset(name, PACKAGE, cls, factory())
        require(isinstance(obj, cls), f"Unable to create {path} as {cls.__name__}")
        return obj

    def save(self, obj):
        require(self.assets.save_loaded_asset(obj, False), f"Failed to save {obj.get_path_name()}")

    def master(self, display=False):
        name = "M_Display" if display else "M_Salon"
        material = self.get_or_create(name, ue.Material, ue.MaterialFactoryNew)
        self.edit.delete_all_material_expressions(material)
        model = ue.MaterialShadingModel
        set_fields(material, two_sided=True,
                   shading_model=model.MSM_UNLIT if display else model.MSM_DEFAULT_LIT)

        def parameter(label, expr_cls, prop, y, **fields):
            node = self.edit.create_material_expression(material, expr_cls, -420, y)
            require(node is not None, f"Failed creating {name}.{label}")
            set_fields(node, parameter_name=label, **fields)
            require(self.edit.connect_material_property(node, "", prop), f"Cannot connect {name}.{label}")

        mp = ue.MaterialProperty
        if display:
            placeholder = ue.load_asset("/Engine/EngineResources/DefaultTexture.DefaultTexture")
            require(isinstance(placeholder, ue.Texture2D), "Missing engine default Texture2D")
            parameter("Portrait", ue.MaterialExpressionTextureSampleParameter2D,
                      mp.MP_EMISSIVE_COLOR, 0, texture=placeholder,
                      sampler_type=ue.MaterialSamplerType.SAMPLERTYPE_COLOR)
        else:
            color = ue.MaterialExpressionVectorParameter
            number = ue.MaterialExpressionScalarParameter
            parameter("Tint", color, mp.MP_BASE_COLOR, -330, default_value=ue.LinearColor(0.5, 0.5, 0.5, 1))
            parameter("Metallic", number, mp.MP_METALLIC, -50, default_value=0.0)
            parameter("Roughness", number, mp.MP_ROUGHNESS, 140, default_value=0.5)
            parameter("Glow", color, mp.MP_EMISSIVE_COLOR, 340, default_value=ue.LinearColor(0, 0, 0, 1))
        self.edit.recompile_material(material)
        self.save(material)
        return material

    def instance(self, parent, item):
        name = "MI_" + item["name"]
        obj = self.get_or_create(name, ue.MaterialInstanceConstant, ue.MaterialInstanceConstantFactoryNew)
        self.edit.set_material_instance_parent(obj, parent)
        rgb = item["color"]
        emission = [x * item["emission"] for x in rgb]
        for key, value in (("Tint", rgb), ("Glow", emission)):
            self.edit.set_material_instance_vector_parameter_value(obj, key, ue.LinearColor(*value, 1.0))
        for key in ("Metallic", "Roughness"):
            self.edit.set_material_instance_scalar_parameter_value(obj, key, item[key.lower()])
        self.edit.update_material_instance(obj)
        # Setters may return False when the value was unchanged on a rebuild.
        for key, value in (("Tint", rgb), ("Glow", emission)):
            c = self.edit.get_material_instance_vector_parameter_value(obj, key)
            require(all(math.isclose(a, b, abs_tol=1e-5, rel_tol=1e-5)
                        for a, b in zip((c.r, c.g, c.b), value)), f"Failed to set {name}.{key}")
        for key in ("Metallic", "Roughness"):
            n = self.edit.get_material_instance_scalar_parameter_value(obj, key)
            require(math.isclose(n, item[key.lower()], abs_tol=1e-5), f"Failed to set {name}.{key}")
        self.save(obj)
        return obj


def build():
    project = Path(ue.Paths.convert_relative_path_to_full(ue.Paths.project_dir()))
    marker = project / "Saved" / "SalonImport.ok"
    marker.parent.mkdir(parents=True, exist_ok=True)
    marker.unlink(missing_ok=True)
    fbx, palette, expected = read_source(project)
    studio = StudioAssets()
    mesh = import_model(studio.tools, fbx)
    bounds = read_mesh_bounds(mesh)
    check_bounds(bounds, expected)
    mapped = [resolve_slot(slot, palette) for slot in mesh.get_editor_property("static_materials")]
    require(len(mapped) > 0, "FBX mesh has no material slots")
    parent = studio.master()
    studio.master(display=True)
    instances = {}
    for i, item in enumerate(mapped):
        name = item["name"]
        if name not in instances:
            instances[name] = studio.instance(parent, item)
        mesh.set_material(i, instances[name])
        require(mesh.get_material(i) == instances[name], f"Cannot bind {name} to slot {i}")
    studio.save(mesh)
    report = {"mesh": mesh.get_path_name(), "bounds_cm": bounds,
              "triangles": mesh.get_num_triangles(0), "slots": len(mapped), "instances": len(instances)}
    ue.log(f"[GTA Salon] Assets saved: {report}")
    marker.write_text(json.dumps(report, indent=2), encoding="utf-8")


if ue is not None:
    build()
elif __name__ == "__main__":
    if sys.argv[1:] != ["--check-source"]:
        raise SystemExit("Run with UnrealEditor-Cmd or pass --check-source to validate the Blender export")
    source, materials, extents = read_source(Path(__file__).resolve().parents[1])
    print(f"{source.name}: {len(materials)} palette entries. Exported bounds in cm: {extents}")
