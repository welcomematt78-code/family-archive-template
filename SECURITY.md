# What the lock does, and what it doesn't

The archive is encrypted on your computer before it is published. The browser downloads scrambled files and opens them only when someone enters the right passphrase.

## It protects against

- Strangers and search engines reading your family's names, stories or photos
- The web host reading them, or someone who copies the files from the host
- A sealed file being altered or swapped for another

## It does not protect against

- **A shared passphrase.** Everyone uses the same one. You cannot remove one person without changing it for all.
- **Copies already made.** Anyone can download the scrambled files and keep them. Changing the passphrase locks the new version, not old copies. That is why a long, random passphrase matters.
- **Relatives saving things.** Anyone who can open the archive can copy it.
- **A dishonest or hacked host.** Someone who can change the website's code could record the passphrase as it is typed.
- **Films.** A YouTube film is not behind the passphrase. Anyone with its link can watch it, and YouTube sees who plays it.
- **Outside clues.** People can still see that the archive exists, how many sealed files it has, their sizes, and when it changes.

Never keep the only copy of anything here, and leave out identity numbers and anything that could hurt a living person.

## The details

- Key: PBKDF2 with SHA-256, 2,000,000 rounds and a new random 16-byte salt for every build
- Encryption: AES-256-GCM with a new random 12-byte value for every file. Each file is bound to its random name.
- Generated passphrases: eight words picked at random from a list of 260, about 64 bits
- All of it uses the encryption built into browsers and Node.js. The code is in [src/lock.js](src/lock.js).

**This has not been independently reviewed.** If you find a problem, please report it privately through the repository's Security tab instead of opening a public issue.
