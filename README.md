# Suhana’s New Year surprise

Open **index.html** in a browser and tap the glowing message. The music starts on that tap. The gift works offline, including the PDF certificate and the bonus photo player.

## Personalize the gift

Open **Personalize.html** in a browser. All four photographs are already included. Tap any of them to replace it. You can edit the captions, your name, the letter, the signature and the last line. The second picture appears on the certificate. If you want to change the music, choose a local MP3 or M4A.

Preview it, then choose **Download gift** before closing the editor. The downloaded **gift.html** contains the finished surprise, including your pictures and music. The editor keeps unsaved changes only in the current tab. Save the file somewhere private.

## Give her the QR card

**In person on a Mac**  
The launcher uses the personalized **index.html** by default. If you made more edits, place the new export in this folder as **gift.html** to use it instead. Connect both devices to the same trusted Wi-Fi. Double-click **Share.command** and leave the Terminal window open. A new card opens in the browser. Anyone on that network with the generated link can view the gift. Keep your Mac awake until she has opened it. Press Control-C in Terminal to stop sharing. Each run creates a new link, so a card saved from an earlier run will expire.

**At a distance**  
If you have an existing web host, the finished HTML is the only file it needs. A publicly hosted file is visible to anyone with access to its URL. Once you have a working web link, open **QR.html**, paste the link and save or print the card. No hosting account is connected to this project. You can also send the HTML as a document to open in a desktop browser.

## Source files

Edit the templates in `src/` and run `python3 build.py` to regenerate the three HTML files. No packages are needed for the build. The Mac sharing launcher uses Python 3. To change the default dedication or sample letter, edit `src/settings.json`. Leave any personalized export in **gift.html** to keep it separate from the generated preview.

The gift uses the four original photos in `assets/photos`, an original instrumental and locally bundled fonts. Both HTML files with photos and the source archive contain private images. The gift makes no network requests to Instagram, the reference site, or a photo service.
