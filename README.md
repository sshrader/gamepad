# Game Pad

Little browser games, plus a launchpad for Solana coins on **Raydium LaunchLab**. Launches are signed in the visitor's own wallet.

Status: first build. **Launching has not been run against a live network.** Test on devnet before mainnet.

## What is in it

- **Play**: Sky Hop, Coin Snake, Rug Dodge and Brick Breaker. No wallet needed. Best scores stay in the visitor's browser.
- **Visitor counter**: unique visitors, shown on the Play page. One network address counts once; only a keyed hash of it is saved, in `DATA_DIR`.
- **Coins**: coins launched from this site, each with a page of public on-chain numbers.
- **Launch**: name, ticker, image and first buy, then approve in Phantom.
- **Claim fees**: the launcher's LaunchLab creator fees.
- **/admin**: create the platform account, claim platform fees, remove or add listings.

## Run

    npm install
    npm run build     # bundles src/launch.js into dist/launch.js
    npm start         # http://localhost:3000
    npm test          # server and game tests, no packages needed
    npm run test:guard  # the check made before a wallet signs

## Settings (environment variables)

| Name | Meaning |
|---|---|
| `CLUSTER` | `mainnet`, anything else is devnet |
| `RPC_URL` | private mainnet RPC, kept on the server |
| `DEVNET_RPC_URL` | private devnet RPC, kept on the server and used for launches too; the public one limits sending and can refuse launches |
| `PUBLIC_URL` | the site's https address, used in coin metadata and share cards |
| `DATA_DIR` | where launches, images and metadata are kept (`/data` if present) |
| `PLATFORM_ID` | Game Pad's own LaunchLab platform account (create it on `/admin`) |
| `ADMIN_TOKEN` | password for `/admin`; use a long random one |
| `FOUNDER_WALLET` | optional; its mainnet launches open GMGN unless the coin is set to another site |
| `TOKEN_CA`, `BLOCKED_WORDS` | optional |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` | turn on AI ideas with Cloudflare Workers AI |
| `OPENAI_API_KEY` | turns on AI ideas with OpenAI, used only if the Cloudflare pair is not set |
| `CLOUDFLARE_TEXT_MODEL`, `CLOUDFLARE_IMAGE_MODEL` | override the Cloudflare models |
| `AI_DAILY_IDEAS`, `AI_DAILY_LOGOS` | site-wide daily caps, default 300 and 100 |
| `AI_TEXT_MODEL`, `AI_IMAGE_MODEL` | override the OpenAI models |

## Deploy on Railway

1. Create a Railway project from the `sshrader/gamepad` repo. `railway.json` sets the build, start command and health check.
2. Add a **Volume** mounted at `/data` so launches, images and metadata survive redeploys.
3. Set at least `CLUSTER`, `RPC_URL` (and `DEVNET_RPC_URL`), `PUBLIC_URL` and `ADMIN_TOKEN`.
4. Open `/admin`, press **Create platform** once per network, set `PLATFORM_ID` to the address shown and redeploy.

## Fees

LaunchLab charges a protocol fee, a platform fee and a creator fee on each trade. Without `PLATFORM_ID`, launches use Raydium's own platform and Game Pad earns nothing. Creator fees collect in one SOL vault per creator wallet and are claimed on the Claim fees tab.

## How a launch works

1. The wallet signs a free sign-in message; the server opens a launch session for one coin.
2. The coin's image and details are saved.
3. The browser builds the launch with the Raydium SDK and checks it (`src/guard.js`): only this coin, and no more SOL than the first buy.
4. The launch is dry run, then the wallet approves it.
5. The server reads the launch from the chain before listing it.

## Adding a game

Add an entry to `GAMES` in `games.js`. The comment at the top of that file lists the functions a game provides, and `test/games.test.js` is where to test its rules.
