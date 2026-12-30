# Chanakkya Chess Academy

## Updating the public site

- In Payload, open Academy Branding to set the in-person monthly fee in rupees and the online monthly range including the ₹ symbols. Enter the complete coach list with portraits to replace the original team. Clear the list to restore it.
- Under Achievements, upload an approved image with the student name and title and publish it. Published photos join the shuffled student spotlight. Allow up to ten minutes for the homepage to refresh. Unpublish before removing unused images from Media. Original numbered photos in public/academy are bundled with the site and need a code update to remove.
- Under Tournaments, feature a student tournament with a future start date to list its name, date and format publicly. Players sign in for the hub.
- Under Daily Puzzles, add a date, FEN, side to move and solution in PGN. A scheduled position takes priority. Otherwise /puzzles uses a random starter. The bundled positions and mating moves are in src/lib/starter-positions.json. Preserve the array order because solve records use the index.
- Direct payment and private lesson enquiries to WhatsApp. No bank details have been published.

## Private materials and activity

- In Worksheets, select the students individually and attach a PDF up to 2 MB. Save and verify with a recipient on /resources. Remove a student to revoke access or delete the record to withdraw the worksheet. Never upload private documents to public Media. The inline viewer hides the standard toolbar where supported. A recipient can still save a copy.
- Students link a Lichess or Chess.com username on /games/external. The existing game sync job supplies game counts and time controls. Older results may lack format details. Counts reflect completed standard games and verified academy puzzles, excluding external puzzle races and idle time.
- Verify the guardian account before linking it under Users. Only linked families see the child’s history on /dashboard/guardian. Keep the public leaderboard separate.

## Launch follow-up

Confirm Mullai School spelling, the Neyveli postal address, domain and DNS access, launch date and training appointment. For a one-hour session allow 20 minutes for profiles, fees and photos, 20 for puzzles and worksheet permissions and 20 for linked accounts and reports.
