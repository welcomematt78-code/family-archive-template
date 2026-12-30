# Family Archive Template

Turn a box of photos, letters and family stories into a website your relatives can explore. Start with a fictional family, then build a passphrase-protected archive on your computer and host it as a static site.

[Try the sample](#try-it) · [Build your archive](docs/SETUP.md) · [Read the privacy limits](SECURITY.md)

![The family tree of a made-up family](docs/tree.jpg)

The Vale and Larkin families shown here are made up, and so is Port Ellery.

## Try it

Install [Node.js](https://nodejs.org) 20.12 or newer. [Download the sample project](https://github.com/welcomematt78-code/family-archive-template/archive/refs/heads/main.zip), unzip it, and open a terminal in the folder containing `package.json`. No extra packages are needed.

```bash
npm start
```

Open http://localhost:4173 and enter the sample passphrase:

```text
paper lantern harbor violin seven otters
```

Follow a branch of the sample tree and open a profile. [Where did you get stuck?](https://github.com/welcomematt78-code/family-archive-template/issues/new?template=feedback.yml) Please use fictional examples in public issues.

## Make it yours

Follow [docs/SETUP.md](docs/SETUP.md). You will put your family in one folder, get a strong passphrase, and publish the finished `dist` folder to any web host.

**Keep your real family out of git.** Your `my-family` folder and passphrase are ignored by git from the start. Leave it that way, even in a private repository.

## What it does

- **Locks everything.** Names, dates, stories, photos and even file names are encrypted on your computer. The web host only ever holds scrambled files.
- **Protects living relatives.** Living people show a birth year, not a birthday, unless you choose otherwise.
- **Shows what is proven.** Each person can be marked as documented, a family story, or not yet confirmed.
- **Plays films politely.** YouTube is not contacted until someone presses Play.
- **Checks before you publish.** The build stops if anything private would be readable.
- **Works on phones,** with a keyboard, and without any outside fonts, trackers or libraries.

![A profile with a film](docs/profile.jpg)

## Before you trust it with your family

Read [SECURITY.md](SECURITY.md). It explains in plain words what the lock does and does not protect. The encryption has not been independently reviewed.

## Commands

| Command | What it does |
| --- | --- |
| `npm start` | Builds the site and shows it on your computer |
| `npm run build` | Seals your family into `dist` and checks it |
| `npm run check` | Checks `dist` again |
| `npm run passphrase` | Makes a passphrase for `my-family` |
| `npm test` | Runs the tests |

## License

[MIT](LICENSE). The sample artwork is part of the project and has the same license. The stand-in film is *Big Buck Bunny*, © Blender Foundation, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), and is played from YouTube, not included here.
