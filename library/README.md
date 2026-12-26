[Russian version](README_RU.md)

# Library

The library stores interesting community maps. If you have a map you want to share, simply create a pull request on GitHub. Nothing except a GitHub account is required.

## How to propose

1. In the game, open the Library and click the "Propose a world or plan to the library" button. A GitHub page will open for creating a new file in the `library` folder.
2. In the export window in the game, copy the world or plan code and paste it into the `code` field.
3. Fill in the name, description, and author. Replace the file name `my-world/world.json` with your own: a folder with a clear Latin name, for example `ring-counter/world.json`.
4. At the bottom of the page, click Propose changes. GitHub will create a copy of the repository and open a pull request.
5. Wait for review. Once accepted, the world will appear in the library for everyone.

If desired, you can add `.md` and `.txt` files to the world directory for more detailed explanations.

## File format

One world or plan is one folder with a `world.json` file:

```json
{
  "type": "world",    \ "world" / "plan" - to choose the type: world / plan
  "name": { "ru": "Название", "en": "Name" },    \ name of the plan/world in any supported languages. At least one of them must be Russian (ru) or English (en)
  "desc": { "ru": "Описание", "en": "Description" },    \ description of the plan/world in any supported languages. At least one of them must be Russian (ru) or English (en)
  "author": "Your name",    \ author name(s)
  "date": "2026-12-26",    \ date the plan/world was created
  "version": 1,    \ version of the plan/world (leave 1 if you are just creating it. If updating, increase the number)
  "tags": ["counter"],    \ write any Latin words to create tags. Make sure they are correct and necessary
  "code": "somesortofcode"    \ paste the world code here in Latin characters
}
```

- `type`: `world` for a whole world or `plan` for a plan that is inserted into someone else's world.
- `name` and `desc`: texts by language.
- `code`: code from the game's export window, on one line.
- `version`: a number. If you improved an already accepted world, increase it: users will see an update button. Do not use decimals, negative numbers, or symbols.
- `tags`: several short Latin words; search uses them.

## What is checked

- The file opens in the game and the code loads without errors.
- The world or plan works as described.
- The name and description contain no insults or advertising.
- The author agrees that the work will be available to everyone.
- The plan may be useful