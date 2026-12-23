# Saleor skills

Publish skills here for developers using or integrating Saleor. Keep contributor workflows in the repository they support.

The complete original skill directories, rules, compiled guides, references, and license were imported from commit `fb1a57255f58950962f6e474ccba1cade40f5163`. Source: [saleor/agent-skills](https://github.com/saleor/agent-skills/tree/fb1a57255f58950962f6e474ccba1cade40f5163).

| Skill                 | Use it for                                               |
| --------------------- | -------------------------------------------------------- |
| `saleor-app`          | Apps, registration, permissions, payments, and webhooks  |
| `saleor-storefront`   | Catalog pages, variant selection, channels, and checkout |
| `saleor-configurator` | Store configuration as code                              |

From this checkout, install a skill into your agent's supported location with:

```sh
npx skills add . --skill saleor-app
```

Replace `saleor-app` with any name above. The docs build also publishes `/.well-known/agent-skills/index.json`, which lists downloadable skills with their supporting files.

The original repository license is preserved in `LICENSE`; individual skill license declarations are retained unchanged.
