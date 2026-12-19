# Optional Mixamo FBX Animations for VRM Characters

ChikaMate already includes a built-in procedural VRM humanoid animator (idle breathing, walking, sitting, waving, sipping tea, laughing, gasping), so **this folder is completely optional**.

If you want full motion-captured animations from **[Mixamo](https://www.mixamo.com)**, download animations with **Format: `FBX Binary (.fbx)`** and **Skin: `Without Skin`**, then drop them here with these filenames:

- `idle.fbx` — Standing idle loop
- `walk.fbx` — Walking loop (enable **"In Place"** on Mixamo!)
- `sit.fbx` — Sitting idle loop
- `wave.fbx` — Waving hello
- `laugh.fbx` — Laughing animation

ChikaMate automatically detects any `.fbx` files placed here and retargets their Mixamo skeleton tracks onto your `.vrm` characters (both VRM 0.x and VRM 1.0).
