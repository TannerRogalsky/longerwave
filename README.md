# Longwave
Real-time online adaptation of the Wavelength party game

## Purpose

The game is an online adaptation of the social game Wavelength, which can be played via telephone or video conference. In times of remote work, home office work and social distancing in the wake of the Corona pandemic, this adaptation supports virtual teaming and shared enjoyment.

In the game, one player describes the other players with a hint on a two-dimensional grid. The grid is bounded by two pairs of opposing terms: one pair for the horizontal axis and one pair for the vertical axis. The aim is to relate the value system of the tipster to one's own value system. The other players discuss how the tipster might understand the clue and where it might lie on this grid.

## How is the game played?

In the game, two teams take turns playing against each other. One team member is shown a grid bounded by two different Spectrum Cards (two pairs of opposing terms). A target point is marked somewhere on the grid. This point is now to be described to the other team members as precisely as possible with a word, a term or a short sentence.

Their own team does not know this position and now tries to hit the point as accurately as possible by placing a marker on the grid. The closer the team has placed the marker to the target, the more points it wins. Up to four points are possible here.

After the team's guess attempt, the other team also has the opportunity to score a point by guessing which quadrant the target is in relative to the other team's guess (up-left, up-right, down-left or down-right). If the team is correct, they receive one point.

The first team to score 10 points wins.

## Translations

To add a new translation, follow these steps:

1. Determine the ISO language code for your target language. See https://www.andiamo.co.uk/resources/iso-language-codes/
2. Add the new language code to `src/i18n.tsx` in the "allLanguages" array
3. Copy the contents of `public/locales/en` into a new folder `public/locales\XX` for your language code
4. Translate the files `translation.json` and `spectrum-cards` into the target language
5. Test the adapted language by starting the local server, selecting the new language and testing the correct display.

If everything is correct, make the updated files available to the upstream as PR.

### Structure of the translation.json
The file is in JSON format. The entries are stored in two hierarchies.

The first hierarchy indicates the file in which the translation is implemented. This information may not be relevant for the user, but it helps to locate the position of the translation more easily in later developments.

The second hierarchy describes the text to be translated. The keys stored here are to be translated into the respective language. Placeholders are possible here, which can be specified with `{{ ... }}` and can be placed anywhere in the entry to be translated, depending on the language.

Sample:

```json
{
    "commonfooter": {
        "developed_by": "was developed by Wolfgang Warsch, Alex Hague and Justin Vickers.",
        "adapted_for_web": "Adapted for web",
        "adapted_for_web_by": "by Evan Bailey and Margarethe Schoen.",
        "support_patreon": "Support us on Patreon!"
    },
    "landingpage": {
    ...
```

Meaning:

`commonfooter`: filename of affected file

`developedby`: string to be translated

...

#### Notes to adding or replacing language strings

You can easily find the positions where the replacements take place via the first and second hierarchy. To do this, open the respective file (example: `commonfooter`) and search for `commonfooter.developed_by`. You can then easily find the context of the replacement.

## Installation

You can simply run the project on your computer. The following steps are necessary:

1. Clone or fork the repository
2. Install node.js (version 22.12 or newer) and npm
3. Change to the project directory
4. Run the command `npm install` to install the dependencies
5. Launch the application on the local system via `npm start` (or `npm run dev`)
6. Open the address shown in the terminal (usually `http://localhost:5173`)

### Available Scripts

In the project directory, you can run:

#### `npm install`

Installs the dependencies locked in `package-lock.json`.

#### `npm start` / `npm run dev`

Runs the app in development mode with Vite.<br />
Open the address shown in the terminal (usually [http://localhost:5173](http://localhost:5173)) to view it in the browser.

The page will reload if you make edits.

#### `npm test`

Runs the test suite once with Vitest.<br />
Use `npm run test:watch` to run the tests in watch mode.

#### `npm run build`

Type-checks the project and builds the app for production into the `dist` folder.

#### `npm run preview`

Serves the production build locally so you can preview it before deployment.

#### `npm run typecheck`

Runs the TypeScript compiler without emitting files.
