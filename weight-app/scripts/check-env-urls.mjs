import { readFileSync } from "fs";

const env = readFileSync(".env", "utf8");

function get(name) {
  const m = env.match(new RegExp(`^${name}=(.*)$`, "m"));
  if (!m) return null;
  let v = m[1].trim();
  if (
    (v.startsWith('"') && v.endsWith('"')) ||
    (v.startsWith("'") && v.endsWith("'"))
  ) {
    v = v.slice(1, -1);
  }
  return v;
}

function check(name) {
  const v = get(name);
  if (!v) {
    return { name, present: false };
  }
  return {
    name,
    present: true,
    startsWithPostgresql: v.startsWith("postgresql://"),
    hasPlaceholder: /(\[YOUR-PASSWORD\]|\[PASSWORD\]|<password>|YOUR-PASSWORD|\[PROJECT-REF\])/i.test(
      v
    ),
    hasNewline: /[\r\n]/.test(v),
    hasInnerWhitespace: /\s/.test(v),
    charLength: v.length,
  };
}

for (const key of ["DATABASE_URL", "DIRECT_URL"]) {
  console.log(JSON.stringify(check(key)));
}
