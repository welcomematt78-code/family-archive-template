# Set up your own archive

## 1. Make your family folder

Copy the sample, then remove its public passphrase:

```bash
cp -R sample-family my-family
rm my-family/passphrase.txt
npm run passphrase
```

Your new passphrase is saved in `my-family/passphrase.txt`. Write it down somewhere safe. If it is lost, nobody can open the published site, including you.

## 2. Add your people

Open `my-family/family.json` in a text editor. Replace the sample people with yours. A person can be as short as this:

```json
{ "id": "ada", "name": "Ada Example" }
```

| Field | What goes in it |
| --- | --- |
| `id` | A short nickname for linking, in small letters, numbers and dashes. Each must be different. |
| `name`, `bornName` | The name to show, and a birth name if it was different |
| `line` | The `id` of a family line from the `lines` list |
| `born`, `died` | `{ "date": "1919-02-11", "place": "…" }`. A date can also be `"1919"` or `"about 1919"`. |
| `living` | `true` for living people |
| `parents`, `partners` | Lists of ids, such as `["ada", "ben"]`. Children and siblings are worked out for you. |
| `photo` | A picture file in `my-family/media` |
| `work`, `summary` | A few words each |
| `story` | A list of paragraphs |
| `status` | `documented`, `family story` or `unconfirmed` |
| `sources` | A list of where the facts came from |
| `media` | A list of `{ "file": "…", "caption": "…", "date": "…" }` |
| `film` | `{ "youtube": "the 11-character id", "title": "…", "length": "9:26", "year": "2026", "note": "…" }` |

At the top of the file, `start` is the id of the person the tree grows from. Set `hideLivingBirthDates` to `false` to show full birthdays.

If you make a mistake, `npm start` tells you who it concerns and what to fix.

## 3. Add photos

Put them in `my-family/media`. The site shows jpg, png, webp, gif and svg files up to 25 MB, though photos under 1 MB open much faster. iPhone HEIC photos need to be exported as JPEG first.

Photos keep hidden details such as where they were taken. Family members who open the archive could see those, so remove them first if that matters.

## 4. Look at it

```bash
npm start
```

Open http://localhost:4173. Only your computer can see it.

## 5. Publish it

Upload the **`dist` folder and nothing else**. Any host that serves plain files over https will work.

With Cloudflare Pages, create a Pages project, choose to upload files directly, and drop in the `dist` folder. Or use the command line:

```bash
npx wrangler pages deploy dist --project-name your-project-name
```

Some hosts, including GitHub Pages, ignore the `_headers` file. The archive still works and stays locked there, but loses a few extra protections.

## 6. Tell the family

Send the web address one way and the passphrase another, such as a text message and a phone call.

## Changing things later

Edit `my-family`, run `npm run build`, and publish `dist` again. Keep a backup of `my-family`: the published site is locked and is not a backup.

To change the passphrase, delete `my-family/passphrase.txt`, run `npm run passphrase`, then build and publish.
