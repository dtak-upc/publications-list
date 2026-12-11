
const fs = require("node:fs");
const { parse } = require("csv-parse/sync");

// Download CSV from FUTUR

async function getCsvFromFutur() {
    const url = "https://futur.upc.edu/xls/projectes/t/ZHRhaw==/agr/RFRBSyAtIERhdGEtaW50ZW5zaXZlIFRlY2hub2xvZ2llcyBhbmQgS25vd2xlZGdlIFN5c3RlbXM=/?locale=en";

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(`HTTP error: ${response.status}`);
    }

    const buffer = await response.arrayBuffer();

    // Decode using Windows-1252
    const decoder = new TextDecoder("windows-1252");

    return decoder.decode(buffer);
}


// Convert CSV to JSON
function getJsonFromCsv(csvText) {
    const data = parse(csvText, {
        columns: true,
        delimiter: ";",
        skip_empty_lines: true,
        bom: true
    });

    fs.writeFileSync(
        "static/projects.json",
        JSON.stringify(data, null, 4),
        "utf-8"
    );

    console.log(`Converted ${data.length} projects`);

    return data;
}

// Generate Markdown from JSON
function generateMarkdownFromJson(publications) {

    // Sort projects by date (newest first)
    publications.sort((a, b) => {
        return new Date(b.Date) - new Date(a.Date);
    });

    // Fix apostrophe encoding issue from FUTUR
    function fixApostrof(string) {
        return string.replace(/\?(?![.!?]?\s*(?:\n|$))/g, "'");
    }

    let markdown = "";
    markdown += "---\nlayout: default\ntitle: Projects\n---\n\n";

    for (const pub of publications) {
        const title = fixApostrof(pub.Title || "Untitled");
        const date = pub.Date || "Unknown year";
        const participants = (pub.Participants || "").split(";");
        const abstract = fixApostrof(pub.Description || "");
        const id = pub.Id || "";

        markdown += `## ${title}\n\n`;
        markdown += `**Date:** ${date}\n\n`;
        markdown += `**URL:** https://futur.upc.edu/${id}\n\n`;
        markdown += `${abstract}\n\n`;
        markdown += `**Participants:**\n`;

        for (const participant of participants) {
            markdown += `- ${participant}\n`;
        }

        markdown += "\n";
    }

    fs.writeFileSync("static/projects.md", markdown, "utf-8");
}

// Main execution
async function main() {
    try {
        const csvText = await getCsvFromFutur();
        const jsonData = getJsonFromCsv(csvText);
        generateMarkdownFromJson(jsonData);

        console.log("Markdown file generated successfully!");
    } catch (error) {
        console.error("Error:", error.message);
    }
}

// Run the script if called directly
main();
