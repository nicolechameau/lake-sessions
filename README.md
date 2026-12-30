# Lake Sessions

Mini app pour téléphone : programme de la semaine, météo de montagne, et stories (titres en Seize Pas, crêtes changées en notes).

Sur iPhone : ouvrir dans Safari, Partager, « Sur l'écran d'accueil ».
Sur Android : ouvrir dans Chrome, menu, « Installer l'application ».

- `programme.js` : jours, transports, plans. Le contenu est chiffré dans `donnees.chiffre.json`.
- `direct.js` : mot de passe, et choix de plan publiés dans la branche `choix`.
- `meteo.js` : prévisions [Open-Meteo](https://open-meteo.com/) (CC-BY 4.0).
- `bulletin.py` : relevé [Weatherline](https://lakedistrict.gov.uk/explore/plan-your-visit/lake-district-weather/weatherline/), traduit par MyMemory, lancé par GitHub Actions.

Les photos restent sur le téléphone, rien n'est envoyé.

Cartes : OpenStreetMap, SRTM, OpenTopoMap (CC-BY-SA), affichées avec Leaflet (BSD-2).
Police de texte : IM Fell English, de Igino Marini, licence SIL Open Font 1.1.
