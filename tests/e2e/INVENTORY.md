# Browser tests: where every earlier script went

Before the suite in this folder, each change was checked with a one-off Playwright script. There were 73 of them. They are kept as they were in `legacy/`, for reference only: they are not run, they target a fixed local port, and many of them drive screens that no longer exist.

Every script is listed below with what it checked. Each behaviour that still exists in the site is covered by a test in this folder (file :: test). A behaviour whose feature was removed is marked **removed**, with the version that removed it. Scripts that only took screenshots or dumped text for a review are marked **review dump**. Those behaviours are covered by the tests named beside them.

| Script | What it checked | Now |
|---|---|---|
| shot.py | Screenshots of the 2.x screens | review dump · `test_welcome_and_help::test_every_help_page_opens_with_its_title` |
| flow.py | 2.x wizard, too-soon note, presets, plan, calendar file, WhatsApp link, kitchen mode | wizard, presets, kitchen mode **removed** (4.0) · `test_new_bake::test_too_soon_offers_the_earliest_time`, `test_bake_page::test_menu_items_and_calendar_file`, `test_welcome_and_help::test_contact_links_and_version` |
| flow2.py | Default loaves, oven method changes preheat, start bake, reload keeps it, season toggle | season toggle, kitchen mode **removed** · `test_new_bake::test_defaults`, `test_instructions::test_oven_card_picks_the_baking_vessel`, `test_bake_page::test_bake_page_head_calendar_and_stages` |
| why.py | "Why" toggle in kitchen mode | **removed** (6.0): "למה" is always shown · `test_instructions::test_instructions_sheet` |
| flow3.py | Landing route, wizard steps, plan days, guide links, share menu, kitchen mode, guides tab | wizard, plan days **removed** · `test_welcome_and_help::test_first_visit_is_welcome_then_the_bakery`, `::test_help_list_opens_a_guide_and_goes_back`, `test_bake_page::test_menu_share_gives_word` |
| flow4.py | Back in the wizard, guide links, mixer text in the plan, speak button | wizard **removed** · mixer moved to the stage (6.2) · `test_new_bake::test_choices_survive_back_and_close`, `test_instructions::test_mixing_card_weighs_each_ingredient_and_picks_hand_or_mixer`, `::test_reading_aloud_stops_with_the_sheet` |
| dbg.py | Mixer choice inside the plan | moved to the stage (6.2) · `test_instructions::test_mixing_card_weighs_each_ingredient_and_picks_hand_or_mixer` |
| flow5.py | Version on screens, recipe table, version hidden in kitchen mode | kitchen mode **removed** · `test_welcome_and_help::test_contact_links_and_version`, `test_bake_page::test_recipe_button_opens_this_bakes_recipe` |
| snap.py | Text of every 3.x screen | review dump · help, new bake and bake page suites |
| app_repl.py | Moving the texts into `texts.js` (a code change, not a test) | not a test |
| snaph.py | HTML of every 3.x screen | review dump · as snap.py |
| welcome_test.py | First and second visit, WhatsApp text, tabs, help list, shared plan on a first visit | `test_welcome_and_help::test_first_visit_is_welcome_then_the_bakery`, `::test_contact_links_and_version`, `::test_help_list_opens_a_guide_and_goes_back`, `test_bake_page::test_shared_plan_link_opens_the_plan_even_on_a_first_visit` |
| ghserver.py | A local server (a tool, not a test) | not a test · `conftest.py` starts its own |
| v4test.py | 4.0 new bake: recipe, times, +30 minutes, oven time, draft, plan, start | draft and plan pages **removed** (5.0) · `test_new_bake::test_half_an_hour_a_tap`, `::test_time_to_eat_on_wheels`, `::test_save_keeps_the_choices_in_the_bake` |
| rev.py | Text of every 4.0 screen | review dump · new bake, bake page and history suites |
| rev2.py | The recipe from a bake is read-only | `test_bake_page::test_recipe_button_opens_this_bakes_recipe` |
| v41.py | Loaves up to 8, recipe, times, fridge option, draft, why, recipe read-only | fridge option, draft **removed** · `test_new_bake::test_loaves_from_one_to_eight`, `test_bake_page::test_recipe_button_opens_this_bakes_recipe` |
| v41b.py | Swipe to delete a finished bake, delete from its page with a confirm | swipe **removed** (5.1, row menus) · `test_bakery_and_history::test_delete_a_finished_bake_from_the_list_asks_twice`, `::test_finished_bake_photo_and_share` |
| v41c.py | Same as v41.py | as v41.py |
| day.py | Cards through a whole day, with and without "next" | review dump · `test_bake_page` card tests, `test_marking::test_now_follows_the_plan_not_the_marks` |
| touch.py | Swipe on a touch screen | **removed** (5.1) · row menu tests in `test_bakery_and_history` |
| touch2.py | Swipe and tap on a touch screen | **removed** (5.1) · as touch.py |
| steps.py | Text of every step (title, detail, signs) | review dump · `test_instructions` |
| bake.py | Kitchen-mode card at set times | **removed** · `test_bake_page` card tests |
| rend.py | Rendering design-board files (not the site) | not a test |
| v5b.py | 4.x data moved into the list, recipe and steps from the menu, other bakes in the times calendar, an old plan link | `test_bakery_and_history::test_old_single_bake_moves_into_the_list`, `::test_times_of_a_new_bake_show_the_other_bakes`, `test_bake_page::test_menu_items_and_calendar_file`, `test_new_bake::test_shared_plan_lists_every_step` |
| v5c.py | Every route opens without errors | `test_welcome_and_help::test_every_help_page_opens_with_its_title` (every test fails on a page error) |
| hero.py | Empty bakery for a new user, the last recipe for a returning one | `test_new_bake::test_empty_bakery_offers_the_next_bread`, `::test_returning_baker_starts_from_the_last_recipe`, `test_bakery_and_history::test_bakery_after_a_bake` |
| v5.py | 5.0 bake page through a day: planned, menu, calendar offer, done bar, zoom, live strip, list | `test_bake_page::test_planned_card_and_calendar_offer`, `::test_menu_items_and_calendar_file`, `test_instructions::test_instructions_sheet`, `test_bakery_and_history::test_live_strip_on_other_pages` |
| touch3.py | Swipe on rows | **removed** (5.1) |
| rows.py | Row menus: open, close, cancel a bake, delete a finished one | `test_bakery_and_history::test_bakery_lists_a_bake_in_progress`, `::test_cancel_from_the_bakery_list_asks_twice`, `::test_delete_a_finished_bake_from_the_list_asks_twice` |
| rows_ios.py | Same, on an iPhone screen | as rows.py |
| strip.py | Live strip above the tabs, at set times | `test_bakery_and_history::test_live_strip_on_other_pages` |
| strip2.py | Live strip on every route, not on its own bake page, clear of the new-bake button | `test_bakery_and_history::test_live_strip_on_other_pages`, `::test_live_strip_is_not_on_its_own_bake_page`, `::test_new_bake_button_with_bakes_in_the_list` |
| strip3.py | Same, fewer routes | as strip2.py |
| single.py | "הפעם הזו בבית" list | **removed** (6.0) |
| stepline.py | "צעד 1 מתוך…" line and its undo | **removed** (6.0) · `test_marking::test_only_the_last_mark_can_be_undone` |
| undo.py | Undo a done step later | `test_marking::test_only_the_last_mark_can_be_undone`, `::test_card_steps_through_its_actions` |
| plan.py | 5.0 timeline: stages, done stages, open stage | timeline **removed** (6.0) · `test_marking::test_done_stages_are_grouped`, `test_bake_page::test_bake_page_head_calendar_and_stages` |
| rows2.py | Row menus after swipe was removed | as rows.py |
| welcome.py | Welcome fits the screen, start button, principles on the how page | `test_welcome_and_help::test_welcome_fits_small_phones_without_scrolling` · principles moved to their own page: `test_new_bake::test_guides_for_the_kitchen_and_baskets` |
| welcome2.py | Same, the help list, the principles page | as welcome.py, `test_welcome_and_help::test_help_list_opens_a_guide_and_goes_back` |
| v510.py | 5.1 timeline: undo, open details | timeline **removed** (6.0) · `test_marking::test_only_the_last_mark_can_be_undone` |
| fix1.py | 5.1 timeline rows | **removed** (6.0) · `test_bake_page::test_wait_lines_between_stages` |
| fix2.py | Changing a mark's time; a future time held at now | `test_marking::test_changing_the_time_of_a_mark`, `::test_a_mark_is_never_later_than_now` |
| fix3.py | Same as fix2.py, with the ring | as fix2.py |
| fix4.py | Links from the timeline to the bake | **removed** (6.0, no links between screens of a bake) |
| fix5.py | No links in the instructions sheet | `test_instructions::test_instructions_sheet` |
| fix6.py | Timeline at set times | **removed** (6.0) · `test_marking` |
| v6.py | 6.0 card and list through the day | `test_bake_page` card tests, `test_marking::test_now_follows_the_plan_not_the_marks` |
| v6c.py | Oven time wheels, a mark's time wheels | `test_new_bake::test_time_to_eat_on_wheels`, `test_marking::test_changing_the_time_of_a_mark` |
| v6d.py | Live strip on three routes | `test_bakery_and_history::test_live_strip_on_other_pages` |
| toast.py | The toast above the tabs | `test_marking::test_only_the_last_mark_can_be_undone` |
| v6e.py | Confirm for earlier steps: no and yes | `test_marking::test_box_of_a_later_step_asks_about_the_ones_before` · a first step opens its instructions since 6.3.6: `::test_box_of_the_next_step_opens_its_instructions_at_any_hour` |
| v6b.py | Full 6.0 walk through a bake with marks | `test_marking` and `test_bake_page` together, `test_bake_page::test_bread_ready_and_finished` |
| v6f.py | Toast on one line | `test_marking::test_only_the_last_mark_can_be_undone` |
| wel.py | Welcome without scrolling on small screens | `test_welcome_and_help::test_welcome_fits_small_phones_without_scrolling` |
| nb.py | Text of the new-bake screen | review dump · `test_new_bake` |
| v61.py | Default choices, starter share by kitchen, kitchen guide, an old link with a season | `test_new_bake::test_defaults`, `::test_starter_share_follows_the_kitchen`, `::test_guides_for_the_kitchen_and_baskets`, `::test_old_links_still_open` · season colours **removed**: `test_welcome_and_help::test_season_colours_are_gone` |
| v62.py | Times page, oven wheels, step link back, mixer and oven tools in the cards | `test_new_bake::test_one_screen_when_to_eat_then_the_recipe`, `::test_time_to_eat_on_wheels`, `test_instructions::test_mixing_card_weighs_each_ingredient_and_picks_hand_or_mixer`, `::test_oven_card_picks_the_baking_vessel` |
| v63.py | Loaf sizes: weights, baskets, link, divide and bake texts, equipment, an old link | `test_new_bake::test_sizes_show_weight_and_basket`, `::test_save_keeps_the_choices_in_the_bake`, `::test_old_links_still_open`, `test_instructions::test_shaping_in_a_basket`, `::test_baking_by_colour_and_smell_and_one_pot_at_a_time`, `test_new_bake::test_guides_for_the_kitchen_and_baskets` |
| fb.py | Choices kept through back, the step link, X | `test_new_bake::test_choices_survive_back_and_close` |
| v631.py | Last recipe, draft after X, draft cleared, recipe link, refresh amounts | `test_new_bake::test_returning_baker_starts_from_the_last_recipe`, `::test_draft_is_cleared_on_save`, `test_bake_page::test_recipe_button_opens_this_bakes_recipe`, `test_instructions::test_amounts_and_info_sign_in_the_list` |
| v632.py | "לא סומן", marking late with a day wheel, edit with a day wheel, calendar links to the bake | `test_marking::test_a_stage_past_without_marks_says_so`, `::test_marking_late_asks_when_with_a_day_wheel`, `::test_marking_late_with_open_steps_before_marks_them_at_their_planned_times`, `test_bake_page::test_menu_items_and_calendar_file` |
| v634.py | Dough amounts in the list and the waiting card | `test_instructions::test_amounts_and_info_sign_in_the_list`, `test_bake_page::test_card_while_away_shows_the_next_amounts` |
| v635.py | The next step's box opens its instructions; later and undo as before | `test_marking::test_box_of_the_next_step_opens_its_instructions_at_any_hour`, `::test_box_of_a_later_step_asks_about_the_ones_before`, `::test_only_the_last_mark_can_be_undone` |
| v64.py | Notes, what to weigh next, the stretching tip, notes in a finished bake | `test_instructions::test_notes_on_steps`, `::test_what_to_weigh_for_the_next_step`, `test_bakery_and_history::test_finished_bake_page` |
| v65.py | Timer through the phone's clock (Android) or a calendar file | phone clock **removed** (6.6) · `test_additions_and_timer::test_timer_button_tells_of_the_full_app_and_offers_the_calendar`, `::test_timer_on_android_opens_google_calendar` |
| v651.py | Timer on the rest card; a note in the card on now | `test_bake_page::test_rest_card_within_a_stage`, `test_instructions::test_notes_on_steps` |
| v66.py | Timer ringing in the app with the screen on | **removed** (6.7) · `test_additions_and_timer::test_timer_close` |
| v67.py | Note examples by step | `test_instructions::test_note_examples_fit_the_step` |
| v68.py | Timer sheet, calendar reminder, Google Calendar on Android | `test_additions_and_timer::test_timer_button_tells_of_the_full_app_and_offers_the_calendar`, `::test_timer_on_android_opens_google_calendar` |
| v68x.py | Additions: mark, change the weight, loaves' weight | `test_additions_and_timer::test_additions_marked_and_counted_in_the_loaves`, `::test_divide_without_additions_uses_the_recipe` |

## Changed since the map was made

- 6.10 joined the recipe and the times on one screen ("מתי אוכלים?" on top), so the step link between them is gone; the time picked is when the bread is eaten. A finished bake's page shares to WhatsApp in place of "לאפות שוב" and "מחיקה" (both still in the bakery list's ⋮ menu).

## Found while mapping

The plan page held code for a running bake (its timeline, "start now", undo), which could not be reached once a plan link with a bake's id opened the bake page itself (6.0). It was removed in 6.8.3; the plan page is unchanged, to the pixel.
