/**
 * 规则库：40 条，覆盖全部 33 种药物成分。
 *
 * 收录标准
 * - 每条必须有说明书或同行评议文献作为 source，没有例外；
 * - 不追求穷举。没有证据的部分让界面显示「暂无规则」，也不编一条凑数；
 * - 数量不设上限：把条数当目标会锁住条数却锁不住覆盖，常见药反而进不来。
 *   取舍过程见 docs/rules.md §3.4。
 *
 * 阈值口径
 * - kind: 'nutrient' —— threshold 为该营养素「一餐的参考上限」，单位见 unit。
 * - kind: 'food'     —— 以该食物的「一份」（portion[0]）作为暴露度 1.0 的参考量。
 * - kind: 'group'    —— 暂未使用，保留给按食物组触发的规则。
 *
 * 严重度
 * - 3 避免：机制明确、后果较重，且证据等级为说明书级别。
 * - 2 注意：会影响药效或吸收，可通过错开时间处理。
 * - 1 记录：证据较弱或仅在大量摄入时有意义。
 *
 * 一处刻意的分级：华法林 × 维生素 K 记为 2 级（注意）。
 * 理由：3 级会被评分公式直接判成「避免」，与「稳定性 > 绝对值、不禁止食用」
 * 的核心主张冲突。3 级提示改由稳定性模型（lib/vitaminK.ts）在 CV>0.5 或
 * spike>2 时单独给出。
 */
import type { Rule } from '../lib/types'

export const RULES: Rule[] = [
  /* ---------------- 华法林 ---------------- */
  {
    id: 'warfarin-vitk',
    drugId: 'warfarin',
    driving: 'effect',
    topic: '维生素 K 负荷',
    target: { kind: 'nutrient', nutrient: 'vitaminK_ug', threshold: 350, unit: 'µg' },
    windowHours: 24,
    severity: 2,
    mechanism:
      '维生素 K 是凝血因子 II、VII、IX、X 羧化反应的辅因子。一餐摄入骤增会在 12–24 小时内削弱华法林的抗凝强度，但真正让 INR 波动的是「这周吃、下周不吃」。',
    advice:
      '保持每天绿叶菜的分量大致相同。想增加摄入时，把它分散到 3–4 天，并在下一次复查时告诉医生调整了饮食结构。',
    evidence: 'label',
    source: '华法林钠片说明书（Coumadin PI）· Warnings: 维持维生素 K 摄入稳定',
  },
  {
    id: 'warfarin-alcohol',
    drugId: 'warfarin',
    driving: 'effect',
    topic: '酒精',
    target: { kind: 'nutrient', nutrient: 'alcohol_g', threshold: 15, unit: 'g' },
    windowHours: 3,
    severity: 2,
    mechanism:
      '急性饮酒会抑制华法林的肝脏代谢，短时间内抬高 INR；长期大量饮酒又诱导代谢、降低药效。方向相反、都不安全，所以关键在「不喝」或「稳定少量」。',
    advice:
      '服药期间尽量不喝酒；如果场合上难免，控制在半杯以内、随餐慢饮，并在次日留意牙龈出血或皮下淤青。',
    evidence: 'label',
    source: '华法林钠片说明书（Coumadin PI）· 酒精可改变抗凝反应',
  },

  {
    id: 'warfarin-natto',
    drugId: 'warfarin',
    driving: 'effect',
    topic: '纳豆（MK-7）',
    target: { kind: 'food', foodIds: ['natto'] },
    windowHours: 24,
    severity: 3,
    mechanism:
      '纳豆富含维生素 K2（MK-7），半衰期约 3 天，长于维生素 K1；对华法林拮抗作用更强、更持久，且发酵后浓度远高于普通黄豆。',
    advice:
      '如果正在服用华法林，建议不要开始吃纳豆；已经在吃的人应保持固定频率，并在加量前先复查 INR。',
    evidence: 'literature',
    source: 'Schurgers LJ et al. Vitamin K-containing dietary supplements. Blood. 2007',
  },

  /* ---------------- MAOI / 利奈唑胺 ---------------- */
  {
    id: 'phenelzine-tyramine',
    drugId: 'phenelzine',
    driving: 'inhibitor',
    topic: '酪胺负荷',
    target: { kind: 'nutrient', nutrient: 'tyramine_mg', threshold: 6, unit: 'mg' },
    windowHours: 2,
    severity: 3,
    mechanism:
      'MAO-A 被不可逆抑制后，肠道与肝脏无法分解酪胺，酪胺进入循环取代去甲肾上腺素储存，可能在 15–60 分钟内引起血压骤升。',
    advice:
      '把腐乳、豆豉、陈年奶酪、腌鱼腊肉这类「一小口就很咸香」的食物替换成新鲜豆制品或鲜肉；外食时先问清有没有发酵调味。',
    evidence: 'label',
    source: 'Nardil（硫酸苯乙肼）说明书 · 低酪胺饮食要求',
  },
  {
    id: 'tranylcypromine-tyramine',
    drugId: 'tranylcypromine',
    driving: 'inhibitor',
    topic: '酪胺负荷',
    target: { kind: 'nutrient', nutrient: 'tyramine_mg', threshold: 6, unit: 'mg' },
    windowHours: 2,
    severity: 3,
    mechanism:
      '与苯乙肼同为不可逆 MAOI。酶活性恢复依赖新酶合成，停药后 2 周内仍需限制酪胺。',
    advice:
      '服药期间及停药后两周内都按同一套低酪胺清单安排饮食，不要因为「今天没吃药」就放开。',
    evidence: 'label',
    source: 'Parnate（硫酸反苯环丙胺）说明书 · 高血压危象警告',
  },
  {
    id: 'selegiline-tyramine',
    drugId: 'selegiline',
    driving: 'inhibitor',
    topic: '酪胺负荷',
    target: { kind: 'nutrient', nutrient: 'tyramine_mg', threshold: 10, unit: 'mg' },
    windowHours: 2,
    severity: 2,
    mechanism:
      '低剂量时选择性抑制 MAO-B，肠道 MAO-A 基本保留，因此「奶酪反应」少见；剂量超过 10mg/日或使用口崩片时选择性下降。',
    advice:
      '常规剂量下不必完全忌口，但一次吃下大量陈年奶酪或发酵豆制品仍建议避免；若剂量上调，请重新按严格清单执行。',
    evidence: 'label',
    source: 'Eldepryl（盐酸司来吉兰）说明书 · 剂量相关的酪胺限制',
  },
  {
    id: 'linezolid-tyramine',
    drugId: 'linezolid',
    driving: 'inhibitor',
    topic: '酪胺负荷',
    target: { kind: 'nutrient', nutrient: 'tyramine_mg', threshold: 6, unit: 'mg' },
    windowHours: 2,
    severity: 3,
    mechanism:
      '利奈唑胺具有可逆的非选择性 MAO 抑制作用，抗菌疗程中同样可能因酪胺引发血压升高，这一点常被忽略。',
    advice:
      '抗感染疗程内按 MAOI 的标准控制酪胺；疗程结束后酶抑制可逆，通常 24–48 小时后恢复正常饮食。',
    evidence: 'label',
    source: 'Zyvox（利奈唑胺）说明书 · MAO 抑制与酪胺警告',
  },

  /* ---------------- 西柚 × CYP3A4 ---------------- */
  {
    id: 'simvastatin-grapefruit',
    drugId: 'simvastatin',
    driving: 'inhibitor',
    topic: '西柚（CYP3A4）',
    target: { kind: 'food', foodIds: ['grapefruit', 'grapefruit-juice'] },
    windowHours: 4,
    severity: 3,
    mechanism:
      '呋喃香豆素不可逆抑制小肠 CYP3A4，使辛伐他汀首过代谢受阻、血药浓度成倍升高，肌病与横纹肌溶解风险随之上升。一次饮用后抑制作用可持续 24–72 小时。',
    advice:
      '用橙子、苹果或白开水替代西柚与葡萄柚汁；如果已经吃了，注意是否出现不明原因的肌肉酸痛或酱油色尿，并及时就医。',
    evidence: 'label',
    source: 'Zocor（辛伐他汀）说明书 · Contraindications: 禁止与葡萄柚汁同服',
  },
  {
    id: 'atorvastatin-grapefruit',
    drugId: 'atorvastatin',
    driving: 'inhibitor',
    topic: '西柚（CYP3A4）',
    target: { kind: 'food', foodIds: ['grapefruit', 'grapefruit-juice'] },
    windowHours: 4,
    severity: 2,
    mechanism:
      '同为 CYP3A4 底物，但阿托伐他汀口服生物利用度较高、清除不完全依赖首过代谢，因此西柚的抬升幅度小于辛伐他汀。',
    advice: '偶尔半个西柚影响有限；不要每天固定喝葡萄柚汁，尤其是大杯（>1.2L/日）长期饮用。',
    evidence: 'label',
    source: 'Lipitor（阿托伐他汀）说明书 · 大量葡萄柚汁可升高暴露',
  },
  {
    id: 'felodipine-grapefruit',
    drugId: 'felodipine',
    driving: 'inhibitor',
    topic: '西柚（CYP3A4）',
    target: { kind: 'food', foodIds: ['grapefruit', 'grapefruit-juice'] },
    windowHours: 4,
    severity: 2,
    mechanism:
      '非洛地平首过代谢几乎全部由肠道 CYP3A4 完成，西柚可使 AUC 约翻倍，表现为血压偏低、头晕、面部潮红、心率加快。',
    advice:
      '同一餐不要配西柚汁；若当天吃了西柚，起身时放慢动作，并留意是否头晕，下次复诊时告知医生。',
    evidence: 'label',
    source: 'Plendil（非洛地平）说明书 · 葡萄柚汁使 AUC 升高约 2 倍',
  },
  {
    id: 'cyclosporine-grapefruit',
    drugId: 'cyclosporine',
    driving: 'inhibitor',
    topic: '西柚（CYP3A4）',
    target: { kind: 'food', foodIds: ['grapefruit', 'grapefruit-juice'] },
    windowHours: 4,
    severity: 2,
    mechanism:
      '西柚同时抑制 CYP3A4 与 P-糖蛋白，环孢素血药浓度上升；治疗窗极窄，浓度偏高会带来肾毒性。',
    advice:
      '固定避开西柚类水果与果汁。若不慎食用，记录时间并在下一次血药浓度监测时说明。',
    evidence: 'label',
    source: 'Neoral（环孢素微乳）说明书 · 葡萄柚汁升高环孢素浓度',
  },

  /* ---------------- 胺碘酮 / 地高辛 ---------------- */
  {
    id: 'amiodarone-iodine',
    drugId: 'amiodarone',
    driving: 'effect',
    topic: '碘负荷',
    target: { kind: 'food', foodIds: ['kelp', 'nori'] },
    windowHours: 24,
    severity: 1,
    mechanism:
      '胺碘酮每 200mg 含碘约 75mg，长期服用本身即处于碘负荷状态；海带、紫菜等高碘食物叠加后，可能诱发或加重甲状腺功能异常。',
    advice:
      '不必完全不吃海藻，但避免每天大量食用海带汤或紫菜；按医嘱每 6 个月复查甲状腺功能。',
    evidence: 'consensus',
    source: 'AACE/ACE 胺碘酮相关甲状腺功能障碍管理共识',
  },
  {
    id: 'digoxin-fiber',
    drugId: 'digoxin',
    driving: 'concentration',
    topic: '膳食纤维',
    target: { kind: 'food', foodIds: ['soybean', 'mungbean', 'corn'] },
    windowHours: 4,
    severity: 1,
    mechanism:
      '大量可溶性纤维与豆类会吸附地高辛、加快肠道通过，降低吸收率；血药浓度下降后强心效果减弱。',
    advice:
      '地高辛与粗粮豆类同餐时不必忌口，但保持每天纤维摄入量稳定；若近期明显增加了粗粮比例，复查时提一句。',
    evidence: 'label',
    source: 'Lanoxin（地高辛）说明书 · 高纤维膳食减少吸收',
  },

  /* ---------------- 左甲状腺素 ---------------- */
  {
    id: 'levothyroxine-calcium',
    drugId: 'levothyroxine',
    driving: 'concentration',
    topic: '钙',
    target: { kind: 'nutrient', nutrient: 'calcium_mg', threshold: 100, unit: 'mg' },
    windowHours: 4,
    severity: 2,
    mechanism:
      '钙离子在肠道与左甲状腺素形成不溶性复合物，使吸收率下降；一杯牛奶（约 270mg 钙）即可产生 measurable 影响。',
    advice:
      '左甲状腺素起床空腹服用，早餐的牛奶、豆腐、钙片安排到 4 小时之后；固定这个顺序比记住剂量更重要。',
    evidence: 'label',
    source: 'Synthroid / 优甲乐说明书 · 与钙剂间隔 4 小时',
  },
  {
    id: 'levothyroxine-iron',
    drugId: 'levothyroxine',
    driving: 'concentration',
    topic: '铁',
    target: { kind: 'nutrient', nutrient: 'iron_mg', threshold: 5, unit: 'mg' },
    windowHours: 4,
    severity: 2,
    mechanism: '铁离子与左甲状腺素螯合，降低其肠道吸收；与铁剂同服时 TSH 常需要重新评估。',
    advice: '铁剂或高铁餐（猪肝、鸭血）与左甲状腺素间隔 4 小时以上，铁剂放在午饭后更省事。',
    evidence: 'label',
    source: 'Synthroid 说明书 · 与铁剂间隔 4 小时',
  },
  {
    id: 'levothyroxine-coffee',
    drugId: 'levothyroxine',
    driving: 'concentration',
    topic: '咖啡',
    target: { kind: 'food', foodIds: ['coffee'] },
    windowHours: 1,
    severity: 2,
    mechanism:
      '咖啡中的多酚与咖啡因可吸附左甲状腺素并加快胃肠通过，使吸收率下降约 30%；「用咖啡送药」是最常见的错误。',
    advice: '用白开水送服，咖啡至少间隔 60 分钟；如果习惯早上喝，先吃药、再洗漱、再喝咖啡。',
    evidence: 'literature',
    source: 'Benvenga S et al. Thyroid. 2008 · 咖啡降低左甲状腺素吸收',
  },
  {
    id: 'levothyroxine-soy',
    drugId: 'levothyroxine',
    driving: 'concentration',
    topic: '大豆',
    target: { kind: 'food', foodIds: ['soymilk', 'soybean'] },
    windowHours: 4,
    severity: 2,
    mechanism: '大豆异黄酮与大豆蛋白可结合左甲状腺素并抑制其吸收，表现为 TSH 上升。',
    advice: '豆浆不与药同服，间隔 4 小时；如果每天固定喝豆浆，保持习惯不变并复查 TSH。',
    evidence: 'literature',
    source:
      'Messina M, Redmond G. Effects of soy protein and soybean isoflavones on thyroid function. Thyroid. 2006',
  },

  /* ---------------- 四环素 / 喹诺酮 ---------------- */
  {
    id: 'tetracycline-calcium',
    drugId: 'tetracycline',
    driving: 'concentration',
    topic: '钙螯合',
    target: { kind: 'nutrient', nutrient: 'calcium_mg', threshold: 150, unit: 'mg' },
    windowHours: 2,
    severity: 2,
    mechanism:
      '四环素与钙形成不溶性螯合物，吸收率可下降 50% 以上；牛奶、豆腐、钙片都属于高钙来源。',
    advice: '服药前后 2 小时不喝牛奶、不吃豆腐或钙片；用温水送服，疗程内把乳制品挪到两餐之间。',
    evidence: 'label',
    source: '四环素片 FDA 通用名标签 · 钙、镁、铁降低吸收',
  },
  {
    id: 'tetracycline-iron',
    drugId: 'tetracycline',
    driving: 'concentration',
    topic: '铁螯合',
    target: { kind: 'nutrient', nutrient: 'iron_mg', threshold: 5, unit: 'mg' },
    windowHours: 2,
    severity: 2,
    mechanism: '铁离子与四环素形成 1:1 螯合物，同样使两者吸收同时下降。',
    advice: '铁剂与四环素间隔 2–3 小时；含铁高的猪肝、鸭血安排在不服药的那一餐。',
    evidence: 'label',
    source: '四环素 FDA 通用名标签 · 铁剂降低吸收',
  },
  {
    id: 'levofloxacin-calcium',
    drugId: 'levofloxacin',
    driving: 'concentration',
    topic: '钙螯合',
    target: { kind: 'nutrient', nutrient: 'calcium_mg', threshold: 150, unit: 'mg' },
    windowHours: 2,
    severity: 2,
    mechanism:
      '氟喹诺酮的 3-羧基与 4-酮基同钙、镁、铁螯合，形成难溶复合物；牛奶同服可使左氧氟沙星 AUC 下降约 30–40%。',
    advice: '本品在服钙、铁、乳制品前 2 小时或后 6 小时使用；早晨用白水服药最省事。',
    evidence: 'label',
    source: 'Levaquin（左氧氟沙星）说明书 · 与含钙制剂间隔 2 小时以上',
  },
  {
    id: 'ciprofloxacin-calcium',
    drugId: 'ciprofloxacin',
    driving: 'concentration',
    topic: '钙螯合',
    target: { kind: 'nutrient', nutrient: 'calcium_mg', threshold: 150, unit: 'mg' },
    windowHours: 2,
    severity: 2,
    mechanism: '与左氧氟沙星同理，钙、镁、铁、锌都会明显降低环丙沙星吸收。',
    advice: '服药前后 2 小时避开牛奶与豆腐；如果早餐固定喝牛奶，把药挪到午餐前空腹服。',
    evidence: 'label',
    source: 'Cipro（环丙沙星）说明书 · 乳制品与含钙饮品降低吸收',
  },
  /* ---------------- 保钾药 / ACEI / ARB ---------------- */
  {
    id: 'spironolactone-potassium',
    drugId: 'spironolactone',
    driving: 'effect',
    topic: '钾负荷',
    target: { kind: 'nutrient', nutrient: 'potassium_mg', threshold: 800, unit: 'mg' },
    windowHours: 6,
    severity: 2,
    mechanism:
      '螺内酯拮抗醛固酮、减少远端肾小管排钾；一餐 800mg 以上的钾（约一根香蕉 + 一碗紫菜汤）叠加后血钾可能越线。',
    advice:
      '不必戒掉水果，把高钾食物分散到全天；不要用含钾代盐，复查时关注血钾与肌酐。',
    evidence: 'label',
    source: 'Aldactone（螺内酯）说明书 · 高钾血症风险',
  },
  {
    id: 'enalapril-potassium',
    drugId: 'enalapril',
    driving: 'effect',
    topic: '钾负荷',
    target: { kind: 'nutrient', nutrient: 'potassium_mg', threshold: 800, unit: 'mg' },
    windowHours: 6,
    severity: 2,
    mechanism: 'ACE 抑制后醛固酮下降，肾脏排钾减少；与高钾饮食、代盐叠加时高钾血症风险上升。',
    advice: '保持蔬果总量稳定，避免一次吃下大量香蕉、紫菜或土豆；不要自行使用低钠盐（多为氯化钾）。',
    evidence: 'label',
    source: 'Vasotec（依那普利）说明书 · 高钾血症警告',
  },
  {
    id: 'losartan-potassium',
    drugId: 'losartan',
    driving: 'effect',
    topic: '钾负荷',
    target: { kind: 'nutrient', nutrient: 'potassium_mg', threshold: 800, unit: 'mg' },
    windowHours: 6,
    severity: 2,
    mechanism: 'ARB 与 ACEI 机制相近，同样会抬高血钾基线。',
    advice: '把高钾食物平均分配到三餐，不要集中在同一顿；代盐换成普通盐（若有高血压请遵医嘱）。',
    evidence: 'label',
    source: 'Cozaar（氯沙坦钾）说明书 · 高钾血症风险',
  },
  {
    id: 'aspirin-alcohol',
    drugId: 'aspirin',
    driving: 'effect',
    topic: '酒精',
    target: { kind: 'nutrient', nutrient: 'alcohol_g', threshold: 15, unit: 'g' },
    windowHours: 3,
    severity: 2,
    mechanism:
      '酒精直接损伤胃黏膜屏障，阿司匹林抑制 COX-1 减少胃黏膜保护性前列腺素，两者叠加使消化道出血风险明显上升。',
    advice: '服药期间尽量不饮酒；如果难免，控制在半杯以内、随餐饮用，并留意黑便与胃痛。',
    evidence: 'label',
    source: '阿司匹林 FDA 标签 · 与酒精同服增加消化道出血',
  },

  /* ---------------- 锂盐 ---------------- */
  {
    id: 'lithium-salt',
    drugId: 'lithium',
    driving: 'effect',
    topic: '钠负荷波动',
    target: { kind: 'food', foodIds: ['sausage', 'salted-fish', 'furu'] },
    windowHours: 12,
    severity: 2,
    mechanism:
      '锂与钠在肾小管竞争重吸收。一餐高盐会让血锂暂时下降，随后的「补偿性」排钠又可能让锂反弹；真正危险的是忽高忽低。',
    advice:
      '保持每天的盐分摄入大致稳定，不要阶段性「突然清淡」或突然吃大量腌制品；天热出汗多时补充水分，复查血锂。',
    evidence: 'label',
    source: 'Lithobid（碳酸锂）说明书 · 钠摄入改变影响血锂',
  },

  /* ---------------- 二甲双胍 / 奥美拉唑 / 铁剂 ---------------- */
  {
    id: 'metformin-alcohol',
    drugId: 'metformin',
    driving: 'effect',
    topic: '酒精与乳酸',
    target: { kind: 'nutrient', nutrient: 'alcohol_g', threshold: 15, unit: 'g' },
    windowHours: 3,
    severity: 2,
    mechanism:
      '酒精促进外周乳酸生成、抑制糖异生，二甲双胍本身增加无氧糖酵解；两者叠加在空腹、肝功能不全时可能诱发乳酸酸中毒（罕见但严重）。',
    advice: '避免空腹饮酒与暴饮；一餐一杯啤酒通常问题不大，但不要在没吃饭的情况下喝烈酒。',
    evidence: 'label',
    source: 'Glucophage（二甲双胍）说明书 · 过量饮酒与乳酸酸中毒',
  },
  {
    id: 'omeprazole-iron',
    drugId: 'omeprazole',
    driving: 'concentration',
    topic: '铁吸收',
    target: { kind: 'nutrient', nutrient: 'iron_mg', threshold: 5, unit: 'mg' },
    windowHours: 4,
    severity: 1,
    mechanism:
      '膳食铁需在胃酸环境中由三价还原为二价才能被吸收；PPI 使胃内 pH 升高，非血红素铁吸收明显下降，长期使用可致缺铁。',
    advice: '长期服用抑酸药的人，把红肉、动物肝脏与维生素 C 丰富的果蔬安排在同一餐，帮助铁吸收。',
    evidence: 'literature',
    source:
      '机制推断：PPI 升高胃内 pH，非血红素铁需酸性环境还原后吸收（说明书明载 B12 与低镁，未明载铁）',
  },
  {
    id: 'calcium-carbonate-iron',
    drugId: 'calcium-carbonate',
    driving: 'concentration',
    topic: '铁吸收竞争',
    target: { kind: 'nutrient', nutrient: 'iron_mg', threshold: 5, unit: 'mg' },
    windowHours: 4,
    severity: 1,
    mechanism: '钙与铁在肠道共用 DMT1 转运通道，钙剂会竞争性抑制膳食铁吸收，单次剂量越大越明显。',
    advice: '钙片与含铁丰富的餐次错开 2 小时；补铁期间钙片放在晚上，铁餐放在中午。',
    evidence: 'literature',
    source: 'Hallberg L et al. Am J Clin Nutr. 1991 · 钙抑制非血红素铁吸收（营养学文献，非药品说明书）',
  },
  {
    id: 'ferrous-sulfate-calcium',
    drugId: 'ferrous-sulfate',
    driving: 'concentration',
    topic: '钙抑制铁吸收',
    target: { kind: 'nutrient', nutrient: 'calcium_mg', threshold: 100, unit: 'mg' },
    windowHours: 4,
    severity: 2,
    mechanism:
      '同餐的钙（牛奶、豆腐、钙片）与铁共用 DMT1 转运通道，钙量越大抑制越明显；一餐 200–300 mg 钙可让非血红素铁吸收下降三成上下。',
    advice: '铁剂用温水送服，前后 2 小时不喝牛奶；配一小杯橙汁或一片维生素 C 能提高吸收。',
    evidence: 'literature',
    source: 'Hallberg L et al. Am J Clin Nutr. 1991 · 钙与铁竞争吸收（营养学文献，非药品说明书）',
  },

  /* ---------------- 常见药识别层补齐的 5 条 ----------------
   * 这 5 条针对的是「中国家庭最常见的用药误区」：
   * 感冒药配酒、甲硝唑/头孢配酒、止痛药配酒、降压药配西柚。
   * 原来 3 条（30 条的锁定）里没有覆盖到其中任何一条，
   * 而这几种药恰好是用户最容易在药箱里翻到、也最容易被当成「没事」的。
   */
  {
    id: 'paracetamol-alcohol',
    drugId: 'paracetamol',
    driving: 'effect',
    topic: '酒精（肝毒性叠加）',
    target: { kind: 'nutrient', nutrient: 'alcohol_g', threshold: 10, unit: 'g' },
    windowHours: 4,
    severity: 2,
    mechanism:
      '酒精诱导 CYP2E1，把对乙酰氨基酚的代谢推向毒性更强的 NAPQI 通路；同时消耗谷胱甘肽，肝脏的解毒余量被两头挤压。空腹、长期饮酒、营养不良时更明显。',
    advice:
      '吃感冒药或退烧药的那几天不要喝酒。复方感冒药里常含同一成分，一天内不要叠加两种——先看成分表，再决定吃几片。',
    evidence: 'label',
    source: '泰诺林（对乙酰氨基酚）说明书 · Warnings: 服药期间不得饮酒',
  },
  {
    id: 'metronidazole-alcohol',
    drugId: 'metronidazole',
    driving: 'effect',
    topic: '酒精（双硫仑样反应）',
    target: { kind: 'nutrient', nutrient: 'alcohol_g', threshold: 5, unit: 'g' },
    windowHours: 12,
    severity: 3,
    mechanism:
      '甲硝唑抑制乙醛脱氢酶，乙醛无法进一步代谢而在体内蓄积，出现面部潮红、心悸、胸闷、恶心呕吐，严重时可致血压下降。阈值很低，一口酒也可能触发。',
    advice:
      '用药期间及停药后 3 天内不要碰任何含酒精的东西——包括藿香正气水、十滴水、酒心巧克力、料酒重的菜。',
    evidence: 'label',
    source: '甲硝唑片说明书 · 用药期间及停药后 3 天内禁止饮酒',
  },
  {
    id: 'cefuroxime-alcohol',
    drugId: 'cefuroxime',
    driving: 'effect',
    topic: '酒精（双硫仑样反应）',
    target: { kind: 'nutrient', nutrient: 'alcohol_g', threshold: 5, unit: 'g' },
    windowHours: 12,
    severity: 3,
    mechanism:
      '含甲硫四氮唑基团的头孢菌素会抑制乙醛脱氢酶，机制与甲硝唑相同。并非所有头孢都有此反应，但临床上统一要求用药期间禁酒。',
    advice:
      '「头孢配酒，说走就走」不是玩笑。用药期间及停药后一周内不饮酒，也不要用含酒精的藿香正气水送服。',
    evidence: 'label',
    source: '西力欣（头孢呋辛酯）说明书 · 用药期间及停药后一周内避免饮酒',
  },
  {
    id: 'ibuprofen-alcohol',
    drugId: 'ibuprofen',
    driving: 'effect',
    topic: '酒精（消化道出血）',
    target: { kind: 'nutrient', nutrient: 'alcohol_g', threshold: 15, unit: 'g' },
    windowHours: 4,
    severity: 2,
    mechanism:
      '布洛芬抑制前列腺素合成，削弱胃黏膜的保护层；酒精直接损伤黏膜并增加胃酸分泌。两者叠加使消化道出血与溃疡风险明显上升。',
    advice:
      '吃止痛药的那天不要喝酒；需要长期服用时随餐吃，并留意黑便、上腹持续疼痛这两个信号。',
    evidence: 'label',
    source: 'Advil / 布洛芬说明书 · Warnings: 避免与酒精同服',
  },
  {
    id: 'amlodipine-grapefruit',
    drugId: 'amlodipine',
    driving: 'inhibitor',
    topic: '西柚（CYP3A4）',
    target: { kind: 'food', foodIds: ['grapefruit', 'grapefruit-juice'] },
    windowHours: 4,
    severity: 1,
    mechanism:
      '美国说明书记载的 20 人研究里，240 mL 西柚汁与单剂 10 mg 氨氯地平同服，血药浓度无显著变化；欧洲 SmPC 仍写「不推荐同服」，理由是那项研究无法考察 CYP3A4 基因多态性，少数人生物利用度可能升高。两端证据不一致，所以这里记为「记录」而不是「避免」。',
    advice:
      '不必刻意忌口。若平时常喝西柚汁，保持习惯稳定，并留意头晕与脚踝水肿；血压有变化时告诉医生你在喝西柚汁。',
    evidence: 'label',
    source:
      'FDA Norvasc 标签 7.3（240 mL 西柚汁对氨氯地平 PK 无显著影响）；EU SmPC 4.5（因 CYP3A4 多态性不推荐同服）',
  },

  /* ---------------- 降压与降糖的三类常见药 ----------------
   * 这一批补的是家庭药箱里出现频率高、却容易被「不影响吃饭」误判的两类：
   * 二氢吡啶类 CCB 与磺脲类降糖药。每条都有说明书原文，见 docs/rules.md §6。
   */

  {
    id: 'nifedipine-grapefruit',
    drugId: 'nifedipine',
    driving: 'inhibitor',
    topic: '西柚（CYP3A4）',
    target: { kind: 'food', foodIds: ['grapefruit', 'grapefruit-juice'] },
    windowHours: 4,
    severity: 2,
    mechanism:
      '硝苯地平首过代谢由肠道 CYP3A4 完成。同服西柚汁时 AUC 与峰浓度约翻倍、半衰期不变，说明是吸收端被放大而不是清除变慢。表现为血压偏低、头晕、面部潮红、反射性心率加快、下肢水肿。',
    advice:
      '说明书原文就是「避免同服」。降压药期间用橙子、苹果替代西柚；已经吃了的话，起身放慢动作，当天多测一次血压。',
    evidence: 'label',
    source:
      'Procardia / Adalat 标签 · Grapefruit Juice: AUC 与 Cmax 约翻倍，明确 Avoid ingestion of grapefruit',
  },
  {
    id: 'verapamil-grapefruit',
    drugId: 'verapamil',
    driving: 'inhibitor',
    topic: '西柚（CYP3A4）',
    target: { kind: 'food', foodIds: ['grapefruit', 'grapefruit-juice'] },
    windowHours: 4,
    severity: 2,
    mechanism:
      '维拉帕米同样经 CYP3A4 代谢，西柚汁可升高其血药浓度。与硝苯地平不同的是它抑制心脏传导，浓度过高时表现为心动过缓、房室传导阻滞，而不只是血压下降。',
    advice:
      '服药期间尽量不喝西柚汁。出现明显乏力、心跳变慢或头晕时，先测脉搏；低于 50 次/分且伴不适要联系医生。',
    evidence: 'label',
    source: 'Calan（盐酸维拉帕米）标签 · Drug Interactions: Grapefruit juice may increase plasma levels of verapamil',
  },
  {
    id: 'verapamil-alcohol',
    drugId: 'verapamil',
    driving: 'concentration',
    topic: '酒精（血醇升高）',
    target: { kind: 'nutrient', nutrient: 'alcohol_g', threshold: 15, unit: 'g' },
    windowHours: 3,
    severity: 2,
    mechanism:
      '这条的方向与大多数规则相反：不是食物影响药，而是药影响酒精。说明书载明维拉帕米可升高血中酒精浓度并延长其作用，叠加后更容易出现面红、头晕、反应变慢。',
    advice:
      '服药期间喝酒要比平时更克制，尤其是需要开车或操作机器时；同样一杯酒，感受可能比以前明显。',
    evidence: 'label',
    source: 'Calan（盐酸维拉帕米）标签 · Drug Interactions: Alcohol — may increase blood alcohol concentrations and prolong its effects',
  },
  {
    id: 'glyburide-alcohol',
    drugId: 'glyburide',
    driving: 'effect',
    topic: '酒精（低血糖）',
    target: { kind: 'nutrient', nutrient: 'alcohol_g', threshold: 15, unit: 'g' },
    windowHours: 4,
    severity: 2,
    mechanism:
      '酒精抑制肝糖异生，而降糖药仍在促胰岛素分泌，两条通路同时压低血糖。格列本脲作用强、半衰期约 10 小时，空腹饮酒时低血糖风险最高，且老年人的心慌、出汗等预警症状常不典型。',
    advice:
      '不要空腹喝酒；喝酒那餐要保证有主食。随身带几块糖，出现手抖、冷汗、心跳快时先测血糖再处理。',
    evidence: 'label',
    source: 'DiaBeta / 格列本脲标签 · Warnings: Hypoglycemia is more likely… when alcohol is ingested',
  },
  {
    id: 'glimepiride-alcohol',
    drugId: 'glimepiride',
    driving: 'effect',
    topic: '酒精（血糖波动）',
    target: { kind: 'nutrient', nutrient: 'alcohol_g', threshold: 15, unit: 'g' },
    windowHours: 4,
    severity: 2,
    mechanism:
      '说明书原文说得很直接：急性与慢性饮酒都可能强化或削弱格列美脲的降糖作用，方向不可预测。也就是说既可能低血糖，也可能血糖反而升高，不能靠「少喝一点」来估算。',
    advice:
      '饮酒当天多测一次血糖，别只凭感觉判断。空腹饮酒与连续几天饮酒都要避免。',
    evidence: 'label',
    source: 'Amaryl（格列美脲）标签 · 7.1: acute and chronic alcohol intake may potentiate or weaken… in an unpredictable fashion',
  },
]

export const RULE_BY_ID: Record<string, Rule> = Object.fromEntries(
  RULES.map((r) => [r.id, r]),
)

export const RULES_BY_DRUG: Record<string, Rule[]> = RULES.reduce(
  (acc, r) => {
    ;(acc[r.drugId] ??= []).push(r)
    return acc
  },
  {} as Record<string, Rule[]>,
)
