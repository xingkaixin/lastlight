from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "assets" / "generated"
OUT = ROOT / "assets" / "sliced"


SHEETS = [
    {
        "source": "defense-tower-sheet.png",
        "folder": "towers",
        "columns": 4,
        "rows": 3,
        "alpha": True,
        "inset": 0.03,
        "names": [
            "lighthouse_core",
            "beacon_turret",
            "mirror_prism_tower",
            "foghorn_shock_tower",
            "flare_mortar",
            "oil_fire_brazier",
            "harpoon_ballista",
            "storm_coil",
            "repair_workshop",
            "seawall_barricade",
            "lens_amplifier",
            "last_light_altar",
        ],
    },
    {
        "source": "enemy-sprite-sheet.png",
        "folder": "enemies",
        "columns": 4,
        "rows": 4,
        "alpha": True,
        "inset": 0.03,
        "names": [
            "drowned_scout",
            "barnacle_crawler",
            "kelp_shambler",
            "tide_hound",
            "lantern_moth_swarm",
            "brine_cultist",
            "armored_crab_brute",
            "fog_wraith",
            "shipwreck_revenant",
            "abyssal_eel_rider",
            "coral_shieldbearer",
            "black_gull_flock",
            "drowned_giant",
            "mirror_eyed_siren",
            "storm_jelly",
            "leviathan_spawn",
        ],
    },
    {
        "source": "terrain-prop-atlas.png",
        "folder": "terrain_props",
        "columns": 5,
        "rows": 4,
        "alpha": True,
        "inset": 0.07,
        "names": [
            "dry_stone_path",
            "wet_stone_path",
            "cracked_path",
            "flooded_path",
            "cliff_edge_straight",
            "cliff_corner",
            "seawall_straight",
            "seawall_corner",
            "shallow_water",
            "deep_water",
            "ruined_plaza",
            "broken_stair",
            "barricade",
            "lamp_post",
            "signal_cable_pole",
            "supply_crate",
            "wreck_plank",
            "anchor",
            "broken_lens_shard",
            "tide_pool",
        ],
    },
    {
        "source": "ui-icon-atlas.png",
        "folder": "ui_icons",
        "columns": 6,
        "rows": 4,
        "alpha": True,
        "inset": 0.20,
        "keep_center_components": True,
        "names": [
            "light_resource",
            "oil_resource",
            "scrap_resource",
            "lens_shard_resource",
            "population_hope",
            "storm_danger",
            "build_tower",
            "upgrade_tower",
            "repair",
            "pause",
            "play",
            "speed_up",
            "wave_incoming",
            "boss_wave",
            "health",
            "shield",
            "range",
            "damage",
            "slow_effect",
            "burn_effect",
            "shock_effect",
            "fog_reveal",
            "map_node",
            "free_level_unlocked",
        ],
    },
    {
        "source": "vfx-projectile-atlas.png",
        "folder": "vfx",
        "columns": 5,
        "rows": 4,
        "alpha": True,
        "inset": 0.02,
        "names": [
            "lighthouse_beam_cone",
            "focused_lens_ray",
            "flare_explosion",
            "oil_fire_burst",
            "burning_ground_patch",
            "electric_storm_arc",
            "shock_impact_ring",
            "fog_reveal_pulse",
            "sonar_ripple",
            "harpoon_projectile",
            "lens_shard_projectile",
            "repair_spark",
            "shield_dome",
            "wave_splash_impact",
            "enemy_spawn_mist",
            "boss_warning_aura",
            "slow_frost_burst",
            "beacon_placement_glow",
            "tower_upgrade_burst",
            "last_stand_radiant_pulse",
        ],
    },
    {
        "source": "environment-parallax-sheet.png",
        "folder": "environment",
        "columns": 1,
        "rows": 4,
        "alpha": False,
        "inset": 0.08,
        "trim_light_border": True,
        "names": [
            "distant_ruined_skyline",
            "storm_sea_and_cliffs",
            "fortress_walls_and_causeway",
            "foreground_rocks_and_debris",
        ],
    },
]


def coord(index: int, total: int, size: int) -> int:
    return round(index * size / total)


def background_color(image: Image.Image) -> tuple[int, int, int]:
    rgb = image.convert("RGB")
    width, height = rgb.size
    samples = []
    for x, y in [
        (0, 0),
        (width - 1, 0),
        (0, height - 1),
        (width - 1, height - 1),
        (width // 2, 0),
        (width // 2, height - 1),
        (0, height // 2),
        (width - 1, height // 2),
    ]:
        samples.append(rgb.getpixel((x, y)))

    return tuple(sorted(channel)[len(channel) // 2] for channel in zip(*samples))


def with_alpha(image: Image.Image) -> Image.Image:
    rgb = image.convert("RGB")
    bg = background_color(rgb)
    rgba = rgb.convert("RGBA")
    pixels = rgba.load()
    width, height = rgba.size

    for y in range(height):
        for x in range(width):
            r, g, b, _ = pixels[x, y]
            distance = ((r - bg[0]) ** 2 + (g - bg[1]) ** 2 + (b - bg[2]) ** 2) ** 0.5
            if distance <= 18:
                alpha = 0
            elif distance >= 72:
                alpha = 255
            else:
                alpha = round((distance - 18) / 54 * 255)
            pixels[x, y] = (r, g, b, alpha)

    return rgba


def inset_cell(image: Image.Image, ratio: float) -> Image.Image:
    if ratio <= 0:
        return image

    width, height = image.size
    inset = max(1, round(min(width, height) * ratio))
    return image.crop((inset, inset, width - inset, height - inset))


def recenter(image: Image.Image, size: tuple[int, int]) -> Image.Image:
    canvas = Image.new("RGBA", size, (0, 0, 0, 0))
    x = (size[0] - image.width) // 2
    y = (size[1] - image.height) // 2
    canvas.alpha_composite(image, (x, y))
    return canvas


def trim_light_border(image: Image.Image) -> Image.Image:
    rgb = image.convert("RGB")
    width, height = rgb.size

    def is_light_row(y: int) -> bool:
        samples = [rgb.getpixel((x, y)) for x in range(0, width, max(1, width // 80))]
        light = sum(1 for r, g, b in samples if (r + g + b) / 3 > 215)
        return light / len(samples) > 0.7

    def is_light_column(x: int) -> bool:
        samples = [rgb.getpixel((x, y)) for y in range(0, height, max(1, height // 40))]
        light = sum(1 for r, g, b in samples if (r + g + b) / 3 > 215)
        return light / len(samples) > 0.7

    top = 0
    while top < height // 3 and is_light_row(top):
        top += 1

    bottom = height
    while bottom > height * 2 // 3 and is_light_row(bottom - 1):
        bottom -= 1

    left = 0
    while left < width // 4 and is_light_column(left):
        left += 1

    right = width
    while right > width * 3 // 4 and is_light_column(right - 1):
        right -= 1

    return image.crop((left, top, right, bottom))


def keep_center_components(image: Image.Image) -> Image.Image:
    rgba = image.convert("RGBA")
    width, height = rgba.size
    pixels = rgba.load()
    seen = set()
    keep = set()
    center_box = (
        round(width * 0.22),
        round(height * 0.22),
        round(width * 0.78),
        round(height * 0.78),
    )

    for start_y in range(height):
        for start_x in range(width):
            if (start_x, start_y) in seen or pixels[start_x, start_y][3] <= 8:
                continue

            stack = [(start_x, start_y)]
            component = []
            seen.add((start_x, start_y))
            min_x = max_x = start_x
            min_y = max_y = start_y

            while stack:
                x, y = stack.pop()
                component.append((x, y))
                min_x = min(min_x, x)
                max_x = max(max_x, x)
                min_y = min(min_y, y)
                max_y = max(max_y, y)
                for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if nx < 0 or ny < 0 or nx >= width or ny >= height:
                        continue
                    if (nx, ny) in seen or pixels[nx, ny][3] <= 8:
                        continue
                    seen.add((nx, ny))
                    stack.append((nx, ny))

            overlaps_center = (
                max_x >= center_box[0]
                and min_x <= center_box[2]
                and max_y >= center_box[1]
                and min_y <= center_box[3]
            )
            if overlaps_center:
                keep.update(component)

    for y in range(height):
        for x in range(width):
            if pixels[x, y][3] > 0 and (x, y) not in keep:
                pixels[x, y] = (*pixels[x, y][:3], 0)

    return rgba


def slice_sheet(sheet: dict[str, object]) -> list[dict[str, object]]:
    image = Image.open(SRC / str(sheet["source"]))
    width, height = image.size
    folder = OUT / str(sheet["folder"])
    folder.mkdir(parents=True, exist_ok=True)

    entries = []
    names = list(sheet["names"])
    columns = int(sheet["columns"])
    rows = int(sheet["rows"])
    use_alpha = bool(sheet["alpha"])
    inset = float(sheet.get("inset", 0))
    center_components = bool(sheet.get("keep_center_components", False))
    trim_border = bool(sheet.get("trim_light_border", False))

    for row in range(rows):
        for column in range(columns):
            index = row * columns + column
            if index >= len(names):
                continue

            left = coord(column, columns, width)
            upper = coord(row, rows, height)
            right = coord(column + 1, columns, width)
            lower = coord(row + 1, rows, height)
            crop = image.crop((left, upper, right, lower))
            cropped = inset_cell(crop, inset)
            if use_alpha:
                crop = recenter(with_alpha(cropped), crop.size)
                if center_components:
                    crop = keep_center_components(crop)
            else:
                crop = cropped
                if trim_border:
                    crop = trim_light_border(crop)

            name = names[index]
            output = folder / f"{name}.png"
            crop.save(output)
            entries.append(
                {
                    "name": name,
                    "source": f"assets/generated/{sheet['source']}",
                    "path": str(output.relative_to(ROOT)),
                    "rect": [left, upper, right - left, lower - upper],
                    "size": [right - left, lower - upper],
                    "alpha": use_alpha,
                }
            )

    return entries


def checker(size: tuple[int, int]) -> Image.Image:
    image = Image.new("RGB", size, (42, 46, 50))
    pixels = image.load()
    block = 12
    for y in range(size[1]):
        for x in range(size[0]):
            if (x // block + y // block) % 2 == 0:
                pixels[x, y] = (54, 58, 62)
    return image


def write_preview(manifest: dict[str, dict[str, list[dict[str, object]]]]) -> None:
    thumb = 120
    pad = 18
    label_h = 22
    columns = 8
    rows = []

    for folder in manifest["assets"]:
        files = sorted((OUT / folder).glob("*.png"))
        rows.append((folder, files, (len(files) + columns - 1) // columns))

    width = columns * thumb + (columns + 1) * pad
    height = sum(label_h + row_count * (thumb + pad) + pad for _, _, row_count in rows) + pad
    canvas = Image.new("RGB", (width, height), (28, 31, 34))
    draw = ImageDraw.Draw(canvas)
    font = ImageFont.load_default()

    y = pad
    for folder, files, row_count in rows:
        draw.text((pad, y), folder, fill=(220, 224, 228), font=font)
        y += label_h
        for index, file in enumerate(files):
            x = pad + (index % columns) * (thumb + pad)
            cell_y = y + (index // columns) * (thumb + pad)
            cell = checker((thumb, thumb))
            image = Image.open(file).convert("RGBA")
            image.thumbnail((thumb - 12, thumb - 12), Image.LANCZOS)
            cell.paste(image, ((thumb - image.width) // 2, (thumb - image.height) // 2), image)
            canvas.paste(cell, (x, cell_y))
        y += row_count * (thumb + pad) + pad

    canvas.save(OUT / "preview-contact-sheet.png")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    manifest = {"assets": {}}
    for sheet in SHEETS:
        manifest["assets"][str(sheet["folder"])] = slice_sheet(sheet)

    (OUT / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    write_preview(manifest)


if __name__ == "__main__":
    main()
