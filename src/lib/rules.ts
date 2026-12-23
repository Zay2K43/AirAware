// Loads the rule tables. A broken table fails the build.
import actions from "../../rules/actions.json" with { type: "json" };
import air from "../../rules/air.json" with { type: "json" };
import heat from "../../rules/heat.json" with { type: "json" };
import { heatTableSchema, ruleTableSchema, strictnessSchema, type RuleTables } from "../../shared/rules";

export const rules: RuleTables = {
  air: ruleTableSchema.parse(air).rules,
  heat: heatTableSchema.parse(heat),
  strictness: strictnessSchema.parse(actions),
};
