# Website von Aletheia Axiom

`site/` ist die fertige Website. `films.json` enthält alle Filme und ihre Texte.

**Selbst-Aktualisierung:** Auf GitHub läuft alle drei Stunden `tools/update.py`. Es liest den öffentlichen YouTube-Feed,
übernimmt neue Filme, geänderte Titel und Thumbnails, blendet entfernte Filme aus und veröffentlicht die Seite neu. Shorts werden ausgelassen.

**Einrichten:** Ordner in ein öffentliches GitHub-Repository laden (Branch `main`). Dann unter Settings > Pages als Quelle „GitHub Actions“ wählen und dort die Domain eintragen.

**Eigene Texte:** In `films.json` das Feld `blurb` ändern. Der Updater überschreibt es nicht. `"early": true` schiebt einen Film zu „Where it started“.
