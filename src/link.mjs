import { api } from "./gh.mjs";
import { RULES } from "./publish.mjs";
import { update } from "./site.mjs";

/**
 * 게시자가 GitHub에서 품앗이 앱을 허락했으면(p.app), 컴퓨터가 꺼져 있어도 웹의 [승인하기]로 합칠 수 있게 원본 보호 규칙에 그 앱을 더한다.
 * 앱은 제출서를 합치는 것만 할 수 있다. 원본에 바로 쓰거나 지우는 것은 여전히 막힌다.
 */
export async function link(p) {
  const rule = (await api(`repos/${p.repo}/rulesets`)).find((r) => r.name === RULES.name);
  if (rule) {
    const { name, target, enforcement, conditions, rules, bypass_actors: may = [] } = await api(`repos/${p.repo}/rulesets/${rule.id}`);
    if (!may.some((a) => a.actor_type === "Integration" && a.actor_id === p.app)) await api(`repos/${p.repo}/rulesets/${rule.id}`, "PUT", { name, target, enforcement, conditions, rules, bypass_actors: [...may, { actor_id: p.app, actor_type: "Integration", bypass_mode: "pull_request" }] });
  }
  await update(p.id, "linked");
}
