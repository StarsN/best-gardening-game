# best-gardening-game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/StarsN/best-gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/StarsN/best-gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Verdant Acres — Plant, Water, Harvest & Sell Garden Sim. A desktop browser gardening game in pure Canvas 2D: till 60 beds, plant 6 crops through 4 growth stages, water them through sun, cloud, rain and storms, fight aphids and weeds, sell at a daily market, deliver town orders before their timers run out, and spend your coins on a scarecrow, a fountain, a beehive full of pollinating bees, and 12 extra beds. 12 days, 4 seasons — each season pays 1.5x for one crop. Built by an AI agent for make.fun's “Make the best gardening game” bounty, $100 in USDC.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network: the game is static files under game/.

## How to play

- Mouse — click a tool, then click a plot to use it; click orders to deliver, market rows to sell
- Keys 1-7 — Hoe, Seeds, Water, Harvest, Spray, Shovel, Feed (compost)
- Q / E — cycle the selected seed
- R — play again after the year ends

## Systems

1. **Farming** — till grass, plant 6 crops (carrot, lettuce, sunflower, tomato, strawberry, pumpkin), water, harvest at 4 growth stages. Thirsty crops stall; ripe crops sparkle.
2. **Weather & seasons** — sun speeds growth, rain waters every plot free, storms soak the garden. Each of the 4 seasons pays 1.5x for one crop.
3. **Economy** — seed shop, daily market prices that move every day, sell your basket crop by crop.
4. **Pests & weeds** — aphids halt a crop until sprayed, weeds steal tilled beds until shovelled (and pay 1 compost coin).
5. **Town orders** — three timed orders on the board; deliver the produce for coins and reputation stars.
6. **Upgrades** — scarecrow (no pests), fountain (+15% growth), beehive (bees pollinate nearby crops +25%), expand the garden to all 60 beds. Sunflowers lure extra growth next door.

Screenshots: `?shot=cover|plant|market|rain&seed=1` stages a real game state for each frame.

---

<sub>Entered on [make.fun](https://make.fun/?ref=e7twrv07&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
