// Stops a deployment when a TMD data file is missing, incomplete, or is a
// Git LFS pointer instead of the data. Usage: node scripts/check-data.js <folder>
const fs = require("fs");
const path = require("path");

// Minimum sizes in bytes, about 90% of each file as of December 2026.
// When a file is added, renamed or made smaller on purpose, update this list.
const FILES = {
  "day_pattern.csv": 49_000_000,
  "df_act_2003_2011.csv": 84_000_000,
  "df_act_2012_2020.csv": 56_000_000,
  "df_act_2021_onward.csv": 19_000_000,
  "df_travel_2003_2020.csv": 66_000_000,
  "df_travel_2021_onward.csv": 12_000_000,
};

const folder = process.argv[2];
if (!folder) {
  console.error("Usage: node scripts/check-data.js <folder>");
  process.exit(1);
}

function problemWith(file, minimum) {
  if (!fs.existsSync(file)) return "is missing";
  const size = fs.statSync(file).size;
  const buffer = Buffer.alloc(4096);
  const fd = fs.openSync(file, "r");
  const read = fs.readSync(fd, buffer, 0, buffer.length, 0);
  fs.closeSync(fd);
  const start = buffer.toString("utf8", 0, read);
  if (start.startsWith("version https://git-lfs")) {
    return "is a Git LFS pointer, not the data";
  }
  const header = start.split(/\r?\n/)[0].split(",");
  if (!header.includes("TUCASEID") || !header.includes("year")) {
    return "does not have the expected column headers";
  }
  if (size < minimum) {
    return `is too small (${size} bytes, expected at least ${minimum})`;
  }
  return null;
}

const problems = Object.entries(FILES)
  .map(([name, minimum]) => [name, problemWith(path.join(folder, name), minimum)])
  .filter(([, problem]) => problem);

if (problems.length > 0) {
  console.error(`\nTMD data check FAILED in "${folder}". Do not deploy.`);
  problems.forEach(([name, problem]) => console.error(`  - ${name} ${problem}`));
  console.error('\nTo download the data, run: git lfs install && git lfs pull\n');
  process.exit(1);
}
console.log(`TMD data check passed in "${folder}" (${Object.keys(FILES).length} files).`);
