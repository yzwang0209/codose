/**
 * 药物库：33 种，按药理分类排列。
 *
 * 说明
 * - 药名用通用名，brand 与 aliases 仅为「认得出」服务，不构成推荐。
 * - aliases 收录常见商品名与俗称，参与搜索；复方制剂不在此层，见 products.ts。
 * - halfLifeHours 为文献常见值的近似，仅用于详情页展示，不参与风险计算。
 * - sources 里同时给出「说明书」与「文献」两类，供证据抽屉引用。
 */
import type { Drug } from '../lib/types'

export const DRUGS: Drug[] = [
  {
    id: 'warfarin',
    name: '华法林',
    aliases: ['华法林钠', '芬兰华法林', '可迈丁', 'Coumadin'],
    brand: '芬兰华法林 / Coumadin',
    class: '抗凝药（维生素 K 拮抗剂）',
    halfLifeHours: 40,
    tmaxHours: 4,
    notes: '靠抑制维生素 K 依赖的凝血因子起效，饮食里维生素 K 的「稳定性」比「多少」更重要。',
    dietFlags: ['维生素 K 稳定性', '酒精', '纳豆'],
    sources: [
      {
        kind: 'label',
        title: '华法林钠片说明书（Coumadin PI）',
        detail:
          'Warnings: 患者应保持维生素 K 摄入（如绿叶蔬菜）相对稳定；饮食结构明显改变时应加强 INR 监测。',
      },
      {
        kind: 'literature',
        title: 'Holbrook AM et al. Systematic overview of warfarin and its drug and food interactions. Arch Intern Med. 2005',
        detail: '维生素 K 摄入量与 INR 呈剂量相关；单次大量摄入可短暂削弱抗凝效果。',
      },
    ],
  },
  {
    id: 'phenelzine',
    name: '苯乙肼',
    aliases: ['拿地尔', 'Nardil'],
    class: '不可逆单胺氧化酶抑制剂（MAOI）',
    halfLifeHours: 11,
    notes: '抑制 MAO-A/B，酪胺无法被代谢，会触发去甲肾上腺素大量释放。',
    dietFlags: ['酪胺 6mg/餐', '发酵食品', '陈年奶酪'],
    sources: [
      {
        kind: 'label',
        title: 'Nardil（硫酸苯乙肼）说明书',
        detail:
          'Warnings: 严格避免含高酪胺的食物（陈年奶酪、发酵豆制品、腌鱼、生啤等），否则可能诱发高血压危象。',
      },
      {
        kind: 'consensus',
        title: 'MAOI 饮食限制清单（多国精神科共识）',
        detail: '酪胺阈值通常按每餐 6mg 掌握，个体差异大。',
      },
    ],
  },
  {
    id: 'tranylcypromine',
    name: '反苯环丙胺',
    aliases: ['帕纳特', 'Parnate'],
    class: '不可逆单胺氧化酶抑制剂（MAOI）',
    halfLifeHours: 2.5,
    notes: '作用不可逆，停药后酶活性恢复仍需约 2 周，饮食限制不能随停药立刻解除。',
    dietFlags: ['酪胺 6mg/餐', '发酵食品'],
    sources: [
      {
        kind: 'label',
        title: 'Parnate（硫酸反苯环丙胺）说明书',
        detail: 'Warnings: 与含酪胺食物合用可致高血压危象；需低酪胺饮食。',
      },
    ],
  },
  {
    id: 'selegiline',
    name: '司来吉兰',
    aliases: ['咪多吡', '司来吉兰片', 'Eldepryl'],
    class: '选择性 MAO-B 抑制剂',
    halfLifeHours: 1.5,
    notes: '低剂量时主要抑制 MAO-B，酪胺限制较宽松；剂量升高或经口崩片吸收增加时风险上升。',
    dietFlags: ['酪胺（剂量相关）'],
    sources: [
      {
        kind: 'label',
        title: 'Eldepryl（盐酸司来吉兰）说明书',
        detail:
          'Warnings: 每日剂量超过 10mg 时需限制酪胺摄入；低剂量下的「奶酪反应」罕见但非零。',
      },
    ],
  },
  {
    id: 'linezolid',
    name: '利奈唑胺',
    aliases: ['斯沃', '利奈唑胺片', 'Zyvox'],
    class: '噁唑烷酮类抗菌药',
    halfLifeHours: 5.5,
    notes: '弱 MAOI 作用，抗菌疗程中同样需要控酪胺；常被忽略的一条。',
    dietFlags: ['酪胺 6mg/餐', '发酵食品'],
    sources: [
      {
        kind: 'label',
        title: 'Zyvox（利奈唑胺）说明书',
        detail:
          'Warnings: 具有可逆性非选择性 MAO 抑制作用；避免大量食用高酪胺食物与饮品。',
      },
    ],
  },
  {
    id: 'simvastatin',
    name: '辛伐他汀',
    aliases: ['舒降之', '辛可', 'Zocor'],
    brand: '舒降之',
    class: 'HMG-CoA 还原酶抑制剂（他汀）',
    halfLifeHours: 2,
    tmaxHours: 1.5,
    notes: '口服生物利用度低、首过代谢依赖 CYP3A4，因此对西柚特别敏感。',
    dietFlags: ['西柚（禁忌）', '酒精'],
    sources: [
      {
        kind: 'label',
        title: 'Zocor（辛伐他汀）说明书',
        detail:
          'Contraindications: 禁与强 CYP3A4 抑制剂（含西柚汁）合用；葡萄柚汁可使血药浓度显著升高，增加肌病/横纹肌溶解风险。',
      },
      {
        kind: 'literature',
        title: 'Bailey DG et al. Grapefruit-medication interactions. CMAJ. 2013',
        detail: '单杯西柚汁即可抑制肠道 CYP3A4，作用可持续 24–72 小时。',
      },
    ],
  },
  {
    id: 'atorvastatin',
    name: '阿托伐他汀',
    aliases: ['立普妥', '阿乐', 'Lipitor'],
    brand: '立普妥',
    class: 'HMG-CoA 还原酶抑制剂（他汀）',
    halfLifeHours: 14,
    tmaxHours: 2,
    notes: '同样是 CYP3A4 底物，但生物利用度较高，西柚的影响小于辛伐他汀。',
    dietFlags: ['西柚（避免大量）'],
    sources: [
      {
        kind: 'label',
        title: 'Lipitor（阿托伐他汀）说明书',
        detail:
          'Drug Interactions: 大量葡萄柚汁（>1.2L/日）可升高阿托伐他汀暴露；建议避免大量饮用。',
      },
    ],
  },
  {
    id: 'felodipine',
    name: '非洛地平',
    aliases: ['波依定', '非洛地平缓释片', 'Plendil'],
    class: '二氢吡啶类钙通道阻滞剂',
    halfLifeHours: 15,
    notes: '首过代谢几乎全由肠道 CYP3A4 完成，西柚会让降压效果「放大」。',
    dietFlags: ['西柚'],
    sources: [
      {
        kind: 'label',
        title: 'Plendil（非洛地平）说明书',
        detail: 'Drug Interactions: 葡萄柚汁可使非洛地平 AUC 升高约 2 倍，应避免同服。',
      },
    ],
  },
  {
    id: 'cyclosporine',
    name: '环孢素',
    aliases: ['新山地明', '环孢素软胶囊', 'Sandimmun'],
    class: '钙调神经磷酸酶抑制剂（免疫抑制）',
    halfLifeHours: 19,
    notes: '治疗窗极窄，血药浓度小幅波动就可能带来肾毒性或排斥。',
    dietFlags: ['西柚', '钾'],
    sources: [
      {
        kind: 'label',
        title: 'Neoral（环孢素微乳）说明书',
        detail: 'Drug Interactions: 葡萄柚汁抑制 CYP3A4 与 P-gp，升高环孢素浓度，应避免。',
      },
    ],
  },
  {
    id: 'amiodarone',
    name: '胺碘酮',
    aliases: ['可达龙', '胺碘酮片', 'Cordarone'],
    class: 'III 类抗心律失常药',
    halfLifeHours: 960,
    notes: '分子含碘约 37%，长期使用本身就可能扰乱甲状腺；额外的高碘饮食是叠加项。',
    dietFlags: ['碘负荷', '西柚（弱）'],
    sources: [
      {
        kind: 'label',
        title: 'Cordarone（盐酸胺碘酮）说明书',
        detail:
          'Warnings: 每 200mg 含碘约 75mg；可能诱发甲亢或甲减，需定期监测甲状腺功能。',
      },
      {
        kind: 'consensus',
        title: '胺碘酮相关甲状腺功能障碍管理共识（AACE/ACE）',
        detail: '高碘摄入（海带、紫菜等）可能加重碘诱发的甲状腺功能异常。',
      },
    ],
  },
  {
    id: 'digoxin',
    name: '地高辛',
    aliases: ['狄戈辛', '地高辛片', 'Lanoxin'],
    class: '强心苷',
    halfLifeHours: 40,
    tmaxHours: 1.5,
    notes: '治疗窗窄，吸收速度受膳食纤维与胃肠动力影响，中毒与剂量只差一点。',
    dietFlags: ['膳食纤维', '钾（低钾更危险）'],
    sources: [
      {
        kind: 'label',
        title: 'Lanoxin（地高辛）说明书',
        detail: 'Drug Interactions: 高纤维膳食（麦麸等）可减少地高辛吸收，降低血药浓度。',
      },
    ],
  },
  {
    id: 'levothyroxine',
    name: '左甲状腺素',
    aliases: ['优甲乐', '雷替斯', 'Euthyrox'],
    brand: '优甲乐',
    class: '甲状腺激素替代',
    halfLifeHours: 168,
    tmaxHours: 3,
    notes: '空腹吸收最好，钙、铁、咖啡、豆制品都会在肠道里「抢位置」。',
    dietFlags: ['钙', '铁', '咖啡', '大豆', '空腹服用'],
    sources: [
      {
        kind: 'label',
        title: 'Synthroid / 优甲乐说明书',
        detail:
          'Dosage and Administration: 早餐前至少 30–60 分钟空腹服用；与钙剂、铁剂、豆制品、咖啡至少间隔 4 小时。',
      },
      {
        kind: 'literature',
        title: 'Benvenga S et al. Thyroid hormone therapy and food interactions. Thyroid. 2008',
        detail: '咖啡、大豆、高纤维食物均可能降低左甲状腺素吸收。',
      },
    ],
  },
  {
    id: 'tetracycline',
    name: '四环素',
    aliases: ['四环素片', '盐酸四环素'],
    class: '四环素类抗菌药',
    halfLifeHours: 9,
    tmaxHours: 2,
    notes: '与钙、铁、镁形成不溶性螯合物，吸收率可掉一半以上。',
    dietFlags: ['钙', '铁', '乳制品'],
    sources: [
      {
        kind: 'label',
        title: '四环素片说明书（FDA 通用名标签）',
        detail:
          'Drug Interactions: 抗酸剂、钙、镁、铁制剂及乳制品可显著降低四环素吸收，应间隔 2 小时以上。',
      },
    ],
  },
  {
    id: 'levofloxacin',
    name: '左氧氟沙星',
    aliases: ['可乐必妥', '左氧氟沙星片', 'Levaquin'],
    class: '氟喹诺酮类抗菌药',
    halfLifeHours: 7,
    notes: '与金属阳离子螯合，牛奶、钙片、豆腐同服会明显降低疗效。',
    dietFlags: ['钙', '铁', '乳制品'],
    sources: [
      {
        kind: 'label',
        title: 'Levaquin（左氧氟沙星）说明书',
        detail:
          'Drug Interactions: 含钙、镁、铁、锌的制剂与乳制品应在本品服用前 2 小时或后 6 小时使用。',
      },
    ],
  },
  {
    id: 'ciprofloxacin',
    name: '环丙沙星',
    aliases: ['悉复欢', '环丙沙星片', 'Cipro'],
    class: '氟喹诺酮类抗菌药',
    halfLifeHours: 4,
    notes: '除钙铁螯合外，还会抑制 CYP1A2，让咖啡因代谢变慢，容易心慌失眠。',
    dietFlags: ['钙', '铁', '咖啡因'],
    sources: [
      {
        kind: 'label',
        title: 'Cipro（环丙沙星）说明书',
        detail:
          'Drug Interactions: 乳制品与含钙饮品降低吸收；与咖啡因合用可延缓咖啡因清除，加重中枢兴奋。',
      },
    ],
  },
  {
    id: 'metformin',
    name: '二甲双胍',
    aliases: ['格华止', '二甲双胍缓释片', 'Glucophage'],
    class: '双胍类降糖药',
    halfLifeHours: 6.2,
    tmaxHours: 2.5,
    notes: '本身不低血糖，但大量饮酒会增加乳酸酸中毒风险，空腹时更明显。',
    dietFlags: ['酒精', '随餐服用'],
    sources: [
      {
        kind: 'label',
        title: 'Glucophage（二甲双胍）说明书',
        detail:
          'Warnings: 过量饮酒会增加乳酸性酸中毒风险，尤其是空腹、营养不良或肝功能不全时。',
      },
    ],
  },
  {
    id: 'glyburide',
    name: '格列本脲',
    aliases: ['优降糖', '格列赫素', 'DiaBeta', 'Micronase'],
    class: '第二代磺脲类降糖药',
    halfLifeHours: 10,
    tmaxHours: 4,
    notes:
      '降糖作用强、半衰期长，是低血糖风险较高的磺脲类。说明书把「饮酒」直接列为低血糖的诱因之一，且老年人的低血糖症状不易识别。',
    dietFlags: ['酒精', '低血糖'],
    sources: [
      {
        kind: 'label',
        title: 'DiaBeta / 格列本脲标签 · Warnings',
        detail:
          'Hypoglycemia is more likely to occur when caloric intake is deficient, after severe or prolonged exercise, when alcohol is ingested, or when more than one glucose-lowering drug is used.',
      },
    ],
  },
  {
    id: 'glimepiride',
    name: '格列美脲',
    aliases: ['亚莫利', '万苏平', 'Amaryl'],
    class: '第三代磺脲类降糖药',
    halfLifeHours: 7,
    tmaxHours: 2.5,
    notes:
      '每日一次的磺脲类。说明书对酒精的表述比格列本脲更谨慎：急性和慢性饮酒都可能强化或削弱降糖作用，方向不可预测，所以不能靠「少喝一点」来规避。',
    dietFlags: ['酒精', '低血糖'],
    sources: [
      {
        kind: 'label',
        title: 'Amaryl（格列美脲）标签 · 7.1',
        detail:
          'Both acute and chronic alcohol intake may potentiate or weaken the glucose-lowering action of glimepiride in an unpredictable fashion.',
      },
    ],
  },
  {
    id: 'spironolactone',
    name: '螺内酯',
    aliases: ['安体舒通', '螺内酯片', 'Aldactone'],
    class: '保钾利尿剂（醛固酮拮抗剂）',
    halfLifeHours: 16,
    notes: '排钠保钾，再叠加高钾饮食或代盐，血钾容易越线。',
    dietFlags: ['钾', '代盐'],
    sources: [
      {
        kind: 'label',
        title: 'Aldactone（螺内酯）说明书',
        detail: 'Warnings: 高钾血症风险；避免同时大量摄入富含钾的食物或含钾代盐。',
      },
    ],
  },
  {
    id: 'enalapril',
    name: '依那普利',
    aliases: ['依苏', '悦宁定', 'Renitec'],
    class: 'ACE 抑制剂',
    halfLifeHours: 11,
    tmaxHours: 1,
    notes: '降低醛固酮，血钾上升；与保钾药、钾补充剂叠加时风险最高。',
    dietFlags: ['钾', '代盐'],
    sources: [
      {
        kind: 'label',
        title: 'Vasotec（马来酸依那普利）说明书',
        detail: 'Warnings: 与保钾利尿剂、钾补充剂或含钾代盐合用可致高钾血症。',
      },
    ],
  },
  {
    id: 'losartan',
    name: '氯沙坦',
    aliases: ['科素亚', '氯沙坦钾片', 'Cozaar'],
    class: '血管紧张素 II 受体拮抗剂（ARB）',
    halfLifeHours: 6,
    notes: '与 ACEI 类似，靠降低醛固酮让血钾上移。',
    dietFlags: ['钾', '代盐'],
    sources: [
      {
        kind: 'label',
        title: 'Cozaar（氯沙坦钾）说明书',
        detail: 'Warnings: 高钾血症风险，尤其合并肾功能不全、糖尿病或钾补充时。',
      },
    ],
  },
  {
    id: 'aspirin',
    name: '阿司匹林',
    aliases: ['拜阿司匹灵', '阿司匹林肠溶片', 'Aspirin'],
    brand: '拜阿司匹灵',
    class: '抗血小板药（COX-1 抑制剂）',
    halfLifeHours: 0.3,
    notes: '抑制血小板聚集 7–10 天，胃黏膜保护同时被削弱，酒精会让出血风险叠加。',
    dietFlags: ['酒精', '胃黏膜刺激'],
    sources: [
      {
        kind: 'label',
        title: '阿司匹林肠溶片说明书（FDA 标签）',
        detail:
          'Warnings: 与酒精同服增加胃肠道出血风险；服药期间避免大量饮酒。',
      },
    ],
  },
  {
    id: 'lithium',
    name: '碳酸锂',
    aliases: ['碳酸锂片'],
    class: '心境稳定剂',
    halfLifeHours: 24,
    notes: '经肾排泄，与钠「同进同出」：突然高盐或低盐、脱水都会让血锂漂移。',
    dietFlags: ['钠摄入稳定性', '饮水', '咖啡因'],
    sources: [
      {
        kind: 'label',
        title: 'Lithobid（碳酸锂）说明书',
        detail:
          'Warnings: 钠摄入量明显改变、脱水或大量出汗可致血锂升高；维持稳定的盐与水分摄入。',
      },
    ],
  },
  {
    id: 'ibuprofen',
    name: '布洛芬',
    aliases: ['芬必得', '美林', '布洛芬缓释胶囊', 'Advil'],
    class: '非甾体抗炎药（NSAID）',
    halfLifeHours: 2,
    tmaxHours: 1.5,
    notes: '抑制前列腺素合成，减少肾脏排钾排钠，和降压药、保钾药一起用时要注意血钾与肾功能。',
    dietFlags: ['钾', '酒精', '胃黏膜刺激'],
    sources: [
      {
        kind: 'label',
        title: 'Advil / 布洛芬说明书',
        detail:
          'Warnings: 与 ACEI/ARB、保钾利尿剂合用可增加高钾血症与肾功能损害风险；避免与酒精同服。',
      },
    ],
  },
  {
    id: 'omeprazole',
    name: '奥美拉唑',
    aliases: ['洛赛克', '奥克', 'Losec'],
    class: '质子泵抑制剂（PPI）',
    halfLifeHours: 1,
    notes: '强力抑酸，胃内酸性环境消失后，膳食铁与维生素 B12 的吸收会打折。',
    dietFlags: ['铁', '维生素 B12', '长期使用'],
    sources: [
      {
        kind: 'label',
        title: 'Prilosec（奥美拉唑）说明书',
        detail: 'Warnings: 长期使用可能引起低镁血症、维生素 B12 缺乏与铁吸收下降。',
      },
    ],
  },
  {
    id: 'calcium-carbonate',
    name: '碳酸钙',
    aliases: ['钙尔奇', '碳酸钙D3'],
    brand: '钙尔奇',
    class: '钙补充剂',
    halfLifeHours: undefined,
    notes: '需要胃酸才能崩解吸收，随餐服用更好；同时会抑制同一餐里铁的吸收。',
    dietFlags: ['铁', '随餐服用', '胃酸'],
    sources: [
      {
        kind: 'label',
        title: '碳酸钙片说明书（FDA OTC 标签）',
        detail: 'Drug Interactions: 钙剂可降低铁剂吸收；与铁剂服用应间隔 2 小时以上。',
      },
    ],
  },
  {
    id: 'ferrous-sulfate',
    name: '硫酸亚铁',
    aliases: ['硫酸亚铁片', '补铁片'],
    class: '铁补充剂',
    halfLifeHours: undefined,
    notes: '空腹吸收最好但刺激胃；钙、茶、咖啡、牛奶都会明显降低吸收。',
    dietFlags: ['钙', '茶/咖啡', '维生素 C 促进吸收'],
    sources: [
      {
        kind: 'label',
        title: '硫酸亚铁片说明书（FDA 标签）',
        detail:
          'Drug Interactions: 钙剂、抗酸剂、茶与咖啡可减少铁吸收；与维生素 C 同服可增加吸收。',
      },
    ],
  },
  {
    id: 'paracetamol',
    name: '对乙酰氨基酚',
    aliases: ['扑热息痛', '醋氨酚', 'Acetaminophen', 'Paracetamol'],
    class: '解热镇痛药（苯胺类）',
    halfLifeHours: 2,
    notes:
      '最常见的退烧止痛成分，藏在几十种复方感冒药里。风险不在单次剂量，而在「不知不觉叠加」与「同时喝酒」：酒精诱导 CYP2E1，把毒性代谢物 NAPQI 的生成推上去。',
    dietFlags: ['酒精', '肝毒性', '复方叠加'],
    sources: [
      {
        kind: 'label',
        title: '泰诺林（对乙酰氨基酚）说明书',
        detail:
          'Warnings: 服药期间不得饮酒。每日最大剂量不超过 2 g（OTC 说明书口径），避免与其他含对乙酰氨基酚的复方感冒药同服。',
      },
      {
        kind: 'literature',
        title: 'Larson AM et al. Acetaminophen-induced acute liver failure. Hepatology. 2005',
        detail: '美国急性肝衰竭病例中对乙酰氨基酚占比接近 50%，其中相当部分为「治疗剂量下的无意过量」。',
      },
    ],
  },
  {
    id: 'metronidazole',
    name: '甲硝唑',
    aliases: ['灭滴灵', '甲硝唑片', 'Flagyl'],
    class: '硝基咪唑类抗菌药',
    halfLifeHours: 8,
    notes:
      '抑制乙醛脱氢酶，酒精的中间产物乙醛堆在体内，出现面部潮红、心悸、恶心呕吐——即双硫仑样反应。停药后酶活性恢复需要时间，限制不能随停药立刻解除。',
    dietFlags: ['酒精', '双硫仑样反应'],
    sources: [
      {
        kind: 'label',
        title: '甲硝唑片说明书',
        detail:
          'Warnings: 用药期间及停药后 3 天内禁止饮酒或含酒精的制剂（包括藿香正气水、酒心巧克力）。',
      },
      {
        kind: 'consensus',
        title: '双硫仑样反应诊治专家共识（2019）',
        detail: '甲硝唑、部分头孢菌素、呋喃唑酮等可抑制乙醛脱氢酶；反应严重程度与饮酒量相关。',
      },
    ],
  },
  {
    id: 'amlodipine',
    name: '氨氯地平',
    aliases: ['络活喜', '苯磺酸氨氯地平', 'Norvasc'],
    class: '二氢吡啶类钙通道阻滞剂',
    halfLifeHours: 35,
    tmaxHours: 8,
    notes:
      '主要经 CYP3A4 代谢。美国说明书的一项 20 人研究里，240 mL 西柚汁与单剂 10 mg 同服，血药浓度无显著变化；欧洲 SmPC 仍因 CYP3A4 多态性不推荐同服。两端证据不一致，本项目按「记录」级提示。',
    dietFlags: ['西柚/柚子', 'CYP3A4'],
    sources: [
      {
        kind: 'label',
        title: 'FDA Norvasc 标签 7.3 / EU SmPC 4.5',
        detail:
          'FDA：240 mL 西柚汁与单剂 10 mg 同服，20 名健康人，氨氯地平药代动力学无显著变化。EU：该研究无法考察 CYP3A4 多态性，因生物利用度可能升高而不推荐同服。',
      },
      {
        kind: 'literature',
        title: 'Bailey DG et al. Grapefruit-medication interactions. CMAJ. 2013',
        detail: '二氢吡啶类 CCB 中非洛地平等对西柚更敏感；氨氯地平的临床证据较弱，不能与辛伐他汀同级处理。',
      },
    ],
  },
  {
    id: 'nifedipine',
    name: '硝苯地平',
    aliases: ['拜新同', '心痛定', '圣通平', 'Adalat', 'Procardia'],
    class: '二氢吡啶类钙通道阻滞剂',
    halfLifeHours: 2,
    tmaxHours: 1,
    notes:
      '速释片半衰期约 2 小时，控释片（拜新同）表观半衰期更长。说明书明确写「避免与西柚汁同服」：同服可使 AUC 与峰浓度约翻倍，机制是小肠 CYP3A4 首过代谢被抑制。',
    dietFlags: ['西柚/柚子', 'CYP3A4'],
    sources: [
      {
        kind: 'label',
        title: 'Procardia / Adalat 标签 · Other Interactions: Grapefruit Juice',
        detail:
          'Coadministration of nifedipine with grapefruit juice resulted in approximately a doubling in nifedipine AUC and Cmax with no change in half-life. Avoid ingestion of grapefruit and grapefruit juice.',
      },
    ],
  },
  {
    id: 'verapamil',
    name: '维拉帕米',
    aliases: ['异搏定', '盐酸维拉帕米', 'Isoptin', 'Calan'],
    class: '非二氢吡啶类钙通道阻滞剂',
    halfLifeHours: 5,
    tmaxHours: 1.5,
    notes:
      '与硝苯地平不同，维拉帕米同时作用于心脏传导系统，因此低血压与心动过缓的风险更值得注意。说明书有两条与饮食相关：西柚汁升高其血药浓度；它又会升高血中酒精浓度并延长酒精作用。',
    dietFlags: ['西柚/柚子', '酒精', 'CYP3A4'],
    sources: [
      {
        kind: 'label',
        title: 'Calan（盐酸维拉帕米）标签 · Drug Interactions',
        detail:
          'Grapefruit juice may increase plasma levels of verapamil. Alcohol: Verapamil may increase blood alcohol concentrations and prolong its effects.',
      },
    ],
  },
  {
    id: 'cefuroxime',
    name: '头孢呋辛酯',
    aliases: ['西力欣', '头孢呋辛', 'Zinnat'],
    class: '第二代头孢菌素',
    halfLifeHours: 1.5,
    notes:
      '部分头孢（含甲硫四氮唑基团者，如头孢哌酮、头孢曲松、头孢呋辛）会抑制乙醛脱氢酶。并非所有头孢都有此反应，但临床上统一要求用药期间禁酒。',
    dietFlags: ['酒精', '双硫仑样反应'],
    sources: [
      {
        kind: 'label',
        title: '西力欣（头孢呋辛酯）说明书',
        detail: 'Warnings: 用药期间及停药后一周内避免饮酒及含酒精制剂。',
      },
      {
        kind: 'consensus',
        title: '双硫仑样反应诊治专家共识（2019）',
        detail: '头孢菌素类中以头孢哌酮、头孢曲松、头孢呋辛报道较多；反应多在饮酒后 15–30 分钟内出现。',
      },
    ],
  },
]

export const DRUG_BY_ID: Record<string, Drug> = Object.fromEntries(
  DRUGS.map((d) => [d.id, d]),
)

export function drugName(id: string): string {
  return DRUG_BY_ID[id]?.name ?? id
}
