import json


# Processing

with open("sources.json", "r", encoding="utf-8") as f:
	sources = json.load(f)

for source in sources:
	source['links']['cbo'] = f"https://carminaburanaonline.github.io/home/source?id={source['id']}"

with open("sources.json", "w", encoding="utf-8") as f:
	json.dump(sources, f, indent=2, ensure_ascii=False)
