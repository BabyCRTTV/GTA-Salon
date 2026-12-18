"""Validate station IDs, spawn, collision and reachability without Unreal."""
from collections import deque
from pathlib import Path
import json
import math

ROOT = Path(__file__).resolve().parents[1]
DATA = json.loads((ROOT / 'Content' / 'Salon' / 'world.json').read_text(encoding='utf-8'))
RADIUS = 24
REACH = 218
STEP = 10


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def inside(p):
    x, y = p
    left, bottom, right, top = DATA['bounds']
    if not left + RADIUS <= x <= right - RADIUS or not bottom + RADIUS <= y <= top - RADIUS:
        return False
    for bx, by, bz, w, d, h in DATA['collisions']:
        if bz + h / 2 <= 10 or bz - h / 2 >= 180:
            continue
        distance = max(0, abs(x - bx) - w / 2)**2 + max(0, abs(y - by) - d / 2)**2
        if distance < RADIUS**2:
            return False
    return True


def can_use(p, target):
    tx, ty, _ = target['position']
    dx, dy = tx - p[0], ty - p[1]
    dist = math.hypot(dx, dy)
    if dist > REACH or dist < 1:
        return False
    for station in DATA['stations']:
        if station is target:
            continue
        sx, sy, _ = station['position']
        a, b = sx - p[0], sy - p[1]
        length = math.hypot(a, b)
        if length > REACH:
            continue
        facing = (dx * a + dy * b) / (dist * length) if length else 0
        if length > 85 and facing < .22:
            continue
        if length - facing * 90 < dist - 90:
            return False
    return True


def check():
    project = json.loads((ROOT / 'GTASalon.uproject').read_text(encoding='utf-8'))
    require(project['Modules'][0]['Name'] == 'GTASalon', 'Runtime module missing')
    ids = [s['id'] for s in DATA['stations']]
    require(len(ids) == len(set(ids)), 'Duplicate station IDs')
    expected = {'Character', 'Hair', 'Makeup', 'Nails', 'Outfit', 'Tattoos', 'Piercings',
                'Accessories', 'Scene', 'Expression', 'Companions', 'deck', 'run', 'looks', 'album'}
    require(expected.issubset(ids), 'Missing ' + str(expected - set(ids)))
    spawn = tuple(DATA['spawn'][:2])
    require(DATA['spawn'][2] == 0 and inside(spawn), 'Entrance must be free at floor height')
    q, seen, reachable = deque([spawn]), {spawn}, set()
    while q:
        p = q.popleft()
        for station in DATA['stations']:
            if station['id'] not in reachable and can_use(p, station):
                reachable.add(station['id'])
        for dx, dy in ((STEP, 0), (-STEP, 0), (0, STEP), (0, -STEP)):
            point = (p[0] + dx, p[1] + dy)
            if point not in seen:
                seen.add(point)
                if inside(point):
                    q.append(point)
    require(reachable == set(ids), 'Unreachable ' + str(set(ids) - reachable))
    print(f"{len(ids)} accessible stations, {len(DATA['collisions'])} collision bounds, "
          f"{len(DATA['lights'])} lights, {STEP} cm sample grid")


if __name__ == '__main__':
    check()
