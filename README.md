# Living Photostrips (PMS Beta Premium): scanner page and AR0 test kit

The viewer site for Living Photostrips: guests point a phone at a printed photo strip and each photo plays the moments
before it was taken. This folder is separate from PMS and PMS Beta; GitHub Pages serves it as a static site.

AR0 checks the hard part before anything is built into PMS Beta: does a phone browser recognize a real printed strip,
place a clip exactly on each photo, and switch clips when you point at another photo? The clips here are test clips
(each one settles on the exact printed photo), not real preparation videos.

## Files

- `index.html`: the guest scanner page (PMS AR5). A Living strip's QR opens `?s=<guest code>&d=<photo sharing script id>`
  (`&a=<school domain>` for a school account's script). The page rebuilds the script.google.com address from the id (a QR
  can never point it anywhere else), asks the script `?ar=<code>` (ready / on the way / removed / ended), loads the
  guest's scan target and strip video as data, and plays the whole strip on the printed one. Also: Watch them here (each
  clip with Save), Download your photos, Close. Test on this computer only: `&data=<local script address>` and
  `&fake=<strip picture>` (a pretend camera), `&debug`. Old test links (`?t=`) go to `test.html`.
- `test.html`: the AR0 test viewer. `?t=<test>` picks a test in `tests/`. Add `&debug` for frame rate and timings.
- `prepare.html`: the test kit. Turns a strip image into a test: AR target, photo positions, one test clip per photo.
- `serve.mjs`: local server for the kit (http://localhost:4190, saves into `tests/`, this computer only).
- `Test kit.bat`: starts the server and opens the kit in Chrome.
- `js/mp4.js`: MP4 writer and H.264 encoder (same as PMS Beta's, so iPhones play the clips).
- `tests/<name>/`: `ar.json`, `target.mind`, `strip.jpg`, `clip-1.mp4` …

## Make a test

1. In PMS Beta, take one session with a staff member (not a customer: the test site is public) and print the strip.
2. PMS Beta → Photobooth → Photos → that session → Files → save the strip image ("design").
   If the layout is not the standard strip: Data & Backup → Booth photos and layouts → Export layouts.
3. Double-click `Test kit.bat`. Choose the strip image and its layout; check that the numbered boxes sit on the photos.
4. Type a test name and click **Make the Test Files**. The files go into `tests/<name>/`.

No strip yet? Click **Make a sample strip**, then print `tests/sample/strip.jpg` at exactly 2 × 6 in.

## Put it online (GitHub Pages)

Once: create a free GitHub account and a public repository (for example `pms-living`), then in this folder:

```
git remote add origin https://github.com/<you>/pms-living.git
git push -u origin main
```

Repository → Settings → Pages → Source: Deploy from a branch → `main` / root. The site is
`https://<you>.github.io/pms-living/`. After each new test: `git add tests && git commit -m "Add test" && git push`.

## The Living strip test (Dec 11 plan)

The plan's Living strips carry their own QR that opens the scanner. `tests/living/` is that test, made with
**Make a Living strip** in the kit: a patterned border, made-up pictures (no people) and a Living QR that opens
`https://alvarezjohnhendrix02.github.io/pms-living/?t=living`.

1. Print `tests/living/strip-4x6.jpg` as a **4 × 6 in** photo (full page, no borders) on the club's usual photo paper and
   cut it in half along the dashed line: two identical strips, as PMS prints them.
2. Scan the strip's QR with the phone camera, tap **Start**, allow the camera and point at the strip. The **whole strip**
   comes alive at once (owner, Dec 11): one video over the whole strip, every photo playing its getting-ready clip in its
   place and all of them settling on the printed photos together, then a moment held still, then again.
3. Back on the start screen, tap **Test: design-only target** and do it again. That target was made with the pictures
   and the QR covered, as if one target served every strip of the design. If it works as well, PMS can make it once
   per design instead of once per guest.

## Test on phones

Open `https://<you>.github.io/pms-living/?t=<name>&debug` (the kit shows a QR code for it), tap **Start**, allow the
camera and point at the printed strip. Write down for an iPhone and an Android phone:

- Is the strip recognized? How far away (cm) and how fast (debug: "first in … s")?
- Does each clip sit exactly on its photo, also when you tilt the strip?
- Does pointing at another photo (or tapping it) play that photo's clip?
- Does the clip stop when the strip leaves the screen, and come back?
- Frame rate (debug "fps") and whether it feels smooth. Any glare problems on the photo paper?

Tuning knobs for the test (add to the address): `cf` (smoothing, default 0.001: lower = steadier, slower),
`beta` (default 1000: higher = follows faster), `miss` and `warm` (frames before lost/found, default 5).
`cam` = camera size the page asks for: `1080` (default, 1920 × 1080: sharp and smooth on the owner's phone), `720` or `480`
(what MindAR asked for by itself: blurry). The debug box shows the size the phone gave.
