export function deserializeJournalText(serialized) {
	const content = JSON.parse(serialized);
	if (Array.isArray(content) && content[0] && Object.keys(content[0]).length === 0) {
		return "";
	}
	if (!content || !Array.isArray(content.blocks)) {
		throw new Error("Invalid journal content.");
	}
	return content.blocks.map((block) => (typeof block?.text === "string" ? block.text : "")).join("\n");
}

export function serializeJournalText(text) {
	const normalizedText = text.replace(/\r\n?/g, "\n");
	if (!normalizedText.trim()) {
		return JSON.stringify([{}]);
	}
	return JSON.stringify({
		blocks: normalizedText.split("\n").map((blockText, index) => ({
			key: index.toString(36).padStart(5, "0").slice(-5),
			text: blockText,
			type: "unstyled",
			depth: 0,
			inlineStyleRanges: [],
			entityRanges: [],
			data: {},
		})),
		entityMap: {},
	});
}
