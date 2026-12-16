const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const query = `query($cursor:String){
 user(login:"vietduy16072004"){
 contributionsCollection {
 totalCommitContributions totalPullRequestContributions totalIssueContributions totalRepositoriesWithContributedCommits
 contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}
 }
 repositories(first:50,after:$cursor,privacy:PUBLIC,ownerAffiliations:[OWNER],isFork:false){
 pageInfo{hasNextPage endCursor}
 nodes{stargazerCount languages(first:100){totalSize edges{size node{name}}}}
 }
 }
}`;
let cursor, c;
const r = [];
do {
  const args = ["api", "graphql", "-f", "query=" + query];
  if (cursor) args.push("-f", "cursor=" + cursor);
  const result = JSON.parse(execFileSync("gh", args, { encoding: "utf8" }));
  if (result.errors) throw Error(JSON.stringify(result.errors));
  const user = result.data.user;
  c = user.contributionsCollection;
  r.push(...user.repositories.nodes);
  const page = user.repositories.pageInfo;
  cursor = page.hasNextPage ? page.endCursor : null;
} while (cursor);
const escapeXml = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const days = c.contributionCalendar.weeks.flatMap((w) => w.contributionDays);
const runs = days
  .map((d) => (d.contributionCount ? "1" : "0"))
  .join("")
  .split("0");
const total = days.reduce((s, d) => s + d.contributionCount, 0);
if (
  !days.length ||
  total !== c.contributionCalendar.totalContributions ||
  !r.length
)
  throw Error("Incomplete GitHub response");
console.log(
  days[0].date,
  days.at(-1).date,
  total,
  "contributions in this period",
);
const lang = Object.create(null);
for (const repo of r)
  for (const { node, size } of repo.languages.edges)
    lang[node.name] = (lang[node.name] || 0) + size;
const sorted = Object.entries(lang).sort((a, b) => b[1] - a[1]),
  sum = sorted.reduce((s, x) => s + x[1], 0);
if (!sum || sum !== r.reduce((n, repo) => n + repo.languages.totalSize, 0))
  throw Error("Incomplete language data");
const list =
  sorted.length > 8
    ? [
        ...sorted.slice(0, 7),
        ["Other", sorted.slice(7).reduce((s, x) => s + x[1], 0)],
      ]
    : sorted;
const white = "#f6f5ff",
  dim = "#b1b7d6",
  purple = "#b5a1ff",
  blue = "#84bdff";
const txt = (x, y, s, z = 18, col = white, w = 400, a = "start") =>
  '<text x="' +
  x +
  '" y="' +
  y +
  '" font-size="' +
  z +
  '" font-weight="' +
  w +
  '" fill="' +
  col +
  '" text-anchor="' +
  a +
  '">' +
  escapeXml(s) +
  "</text>";
const box = (x, y, w, h, c, r = 0) =>
  '<rect x="' +
  x +
  '" y="' +
  y +
  '" width="' +
  w +
  '" height="' +
  h +
  '" fill="' +
  c +
  '" rx="' +
  r +
  '"/>';
const circle = (x, y, r, c) =>
  '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>';
// Remix Icon glyphs from Iconify
const glyphs = {
  "git-commit-line":
    '<path fill="currentColor" d="M15.874 13a4.002 4.002 0 0 1-7.748 0H3v-2h5.126a4.002 4.002 0 0 1 7.748 0H21v2zM12 14a2 2 0 1 0 0-4a2 2 0 0 0 0 4"/>',
  "git-pull-request-line":
    '<path fill="currentColor" d="M15 5h2a2 2 0 0 1 2 2v8.17a3.001 3.001 0 1 1-2 0V7h-2v3l-4.5-4L15 2zM5 8.83a3.001 3.001 0 1 1 2 0v6.34a3.001 3.001 0 1 1-2 0zM6 7a1 1 0 1 0 0-2a1 1 0 0 0 0 2m0 12a1 1 0 1 0 0-2a1 1 0 0 0 0 2m12 0a1 1 0 1 0 0-2a1 1 0 0 0 0 2"/>',
  "bug-line":
    '<path fill="currentColor" d="M13 19.9a5 5 0 0 0 4-4.9v-3c0-.701-.144-1.378-.415-2h-9.17A5 5 0 0 0 7 12v3a5 5 0 0 0 4 4.9V14h2zm-7.464-2.21A7 7 0 0 1 5 15H2v-2h3v-1c0-.643.087-1.265.249-1.856L3.036 8.866l1-1.732L6.056 8.3a7 7 0 0 1 .199-.3h11.49q.103.148.199.3l2.02-1.166l1 1.732l-2.213 1.278c.162.59.249 1.213.249 1.856v1h3v2h-3a7 7 0 0 1-.536 2.69l2.5 1.444l-1 1.732l-2.526-1.458A6.99 6.99 0 0 1 12 22a6.99 6.99 0 0 1-5.438-2.592l-2.526 1.458l-1-1.732zM8 6a4 4 0 1 1 8 0z"/>',
  "git-repository-line":
    '<path fill="currentColor" d="M13 21v2.5l-3-2l-3 2V21h-.5A3.5 3.5 0 0 1 3 17.5V5a3 3 0 0 1 3-3h14a1 1 0 0 1 1 1v17a1 1 0 0 1-1 1zm0-2h6v-3H6.5a1.5 1.5 0 0 0 0 3H7v-2h6zm6-5V4H6v10.035Q6.245 14 6.5 14zM7 5h2v2H7zm0 3h2v2H7zm0 3h2v2H7z"/>',
  "star-line":
    '<path fill="currentColor" d="m12 18.26l-7.053 3.948l1.575-7.928L.588 8.792l8.027-.952L12 .5l3.385 7.34l8.027.952l-5.934 5.488l1.575 7.928zm0-2.292l4.247 2.377l-.948-4.773l3.573-3.305l-4.833-.573l-2.038-4.419l-2.039 4.42l-4.833.572l3.573 3.305l-.948 4.773z"/>',
};
const icon = (key, x, y, color) =>
  '<g transform="translate(' +
  x +
  " " +
  y +
  ') scale(.86)">' +
  glyphs[key].replaceAll("currentColor", color) +
  "</g>";
const summaries = new Map();
function card(name, body, summary) {
  summaries.set(name, summary);
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="246" font-family="Segoe UI,Arial,sans-serif"><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#201945"/><stop offset="1" stop-color="#0d1121"/></linearGradient><linearGradient id="line"><stop stop-color="#8151ff"/><stop offset="1" stop-color="#79c8ff"/></linearGradient></defs>' +
    box(0, 0, 500, 246, "url(#bg)", 18) +
    body +
    "</svg>";
  fs.writeFileSync("assets/profile/" + name + ".svg", svg + "\n");
}
const metrics = [
  ["git-commit-line", "Commits", c.totalCommitContributions],
  ["git-pull-request-line", "Pull requests", c.totalPullRequestContributions],
  ["bug-line", "Issues", c.totalIssueContributions],
  [
    "git-repository-line",
    "Repos with commits",
    c.totalRepositoriesWithContributedCommits,
  ],
  ["star-line", "Stars earned", r.reduce((s, x) => s + x.stargazerCount, 0)],
];
let s = txt(26, 40, "GitHub Stats", 25, purple, 700);
metrics.forEach(([k, l, n], i) => {
  let y = 78 + 34 * i;
  s +=
    icon(k, 26, y - 16, blue) +
    txt(58, y, l, 18) +
    txt(272, y, n, 19, white, 700, "end");
});
let share =
  c.totalCommitContributions /
  Math.max(1, c.totalCommitContributions + c.totalPullRequestContributions);
s +=
  '<g transform="rotate(-90 390 127)"><circle cx="390" cy="127" r="62" fill="none" stroke="#78baff" stroke-width="10"/><circle cx="390" cy="127" r="62" fill="none" stroke="#9266ff" stroke-width="10" stroke-dasharray="' +
  share * 124 * Math.PI +
  ' 400"/></g>' +
  txt(390, 131, Math.round(share * 100) + "%", 32, white, 700, "middle") +
  txt(390, 153, "commits", 15, dim, 400, "middle") +
  txt(390, 219, "Commits + PRs", 16, dim, 400, "middle");
card(
  "stats",
  s,
  metrics.map(([, label, value]) => label + " " + value).join(", "),
);
s =
  txt(26, 40, "Most Used Languages", 25, purple, 700) +
  txt(
    26,
    65,
    "Share of code by bytes in " + r.length + " public, non-fork repos",
    16,
    dim,
  );
let x = 26;
list.forEach(([l, n], i) => {
  const color = [
      "#956cff",
      "#68baff",
      "#59d6ce",
      "#f1ca75",
      "#ec92b6",
      "#ab9bed",
      "#83dd98",
      "#9098b4",
    ][i],
    p = n / sum,
    w = 448 * p,
    X = i < 4 ? 32 : 265,
    Y = 129 + 31 * (i % 4);
  s +=
    box(x, 82, w, 12, color) +
    circle(X, Y - 6, 6, color) +
    txt(X + 15, Y, l, Math.min(17, 210 / l.length)) +
    txt(X + 201, Y, (p * 100).toFixed(2) + "%", 17, dim, 600, "end");
  x += w;
});
card(
  "languages",
  s,
  "Public code by bytes, " +
    list
      .map(
        ([name, bytes]) => name + " " + ((100 * bytes) / sum).toFixed(2) + "%",
      )
      .join(", "),
);
s =
  txt(26, 40, "Contribution Streaks", 25, purple, 700) +
  box(165, 78, 1, 110, "#444268") +
  box(334, 78, 1, 110, "#444268") +
  '<circle cx="250" cy="107" r="44" fill="#241e50" stroke="url(#line)" stroke-width="5"/>';
[
  [83, total, "Contributions", "Public activity"],
  [250, runs.at(-1).length, "Current streak", "day"],
  [417, Math.max(...runs.map((a) => a.length)), "Longest streak", "days"],
].forEach(([x, n, l, u]) => {
  s +=
    txt(x, 121, n, String(n).length > 3 ? 32 : 41, white, 700, "middle") +
    txt(x, 178, l, 18, x === 250 ? purple : white, 600, "middle") +
    txt(
      x,
      204,
      u === "Public activity" ? u : n === 1 ? "day" : "days",
      16,
      dim,
      400,
      "middle",
    );
});
card(
  "streaks",
  s,
  [
    total + " public contributions",
    "current streak in days " + runs.at(-1).length,
    "longest streak in days " + Math.max(...runs.map((run) => run.length)),
  ].join(", "),
);

// External SVG labels are unavailable to readers of the containing HTML.
let readme = fs.readFileSync("README.md", "utf8");
for (const [name, summary] of summaries) {
  const prefix = 'src="./assets/profile/' + name + '.svg" alt="';
  const start = readme.indexOf(prefix);
  if (start < 0) throw Error("Missing README card: " + name);
  const offset = start + prefix.length;
  const end = readme.indexOf('"', offset);
  if (end < 0 || readme.slice(offset, end).includes("\n")) {
    throw Error("Invalid alt text for " + name);
  }
  readme =
    readme.slice(0, offset) +
    escapeXml(summary).replaceAll('"', "&quot;") +
    readme.slice(end);
}
fs.writeFileSync("README.md", readme);
