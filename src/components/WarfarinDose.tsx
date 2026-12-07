/**
 * 华法林剂量参考（IWPC 2009）。
 *
 * 定位：解释「基因型 + 年龄 + 体重」如何影响维持剂量，帮助理解为什么同样是 3mg
 * 有人偏高有人偏低。它不读取也不修改用户的用药方案，只做参考与差异提示。
 */
import { useMemo, useState } from 'react'
import { useStore } from '../lib/store'
import {
  compareWithCurrent,
  dailyDoseOf,
  iwpcDose,
  type Cyp2c9Genotype,
  type Vkorc1Genotype,
  type WarfarinRace,
} from '../lib/warfarin'

const VKORC1_OPTIONS: { value: Vkorc1Genotype; label: string }[] = [
  { value: 'GG', label: 'G/G' },
  { value: 'GA', label: 'G/A' },
  { value: 'AA', label: 'A/A' },
  { value: 'unknown', label: '未知' },
]

const CYP2C9_OPTIONS: { value: Cyp2c9Genotype; label: string }[] = [
  { value: '*1/*1', label: '*1/*1' },
  { value: '*1/*2', label: '*1/*2' },
  { value: '*1/*3', label: '*1/*3' },
  { value: '*2/*2', label: '*2/*2' },
  { value: '*2/*3', label: '*2/*3' },
  { value: '*3/*3', label: '*3/*3' },
  { value: 'unknown', label: '未知' },
]

const RACE_OPTIONS: { value: WarfarinRace; label: string }[] = [
  { value: 'asian', label: '亚洲' },
  { value: 'white', label: '白人' },
  { value: 'black', label: '黑人' },
  { value: 'mixed', label: '混合 / 其他' },
  { value: 'unknown', label: '未知' },
]

export function WarfarinDose() {
  const regimens = useStore((s) => s.regimens)
  const current = regimens.find((r) => r.drugId === 'warfarin')

  // 默认全空：没有用户参数就不输出任何剂量数字，避免「演示值被当成个体化结论」
  const [age, setAge] = useState('')
  const [height, setHeight] = useState('')
  const [weight, setWeight] = useState('')
  const [vkorc1, setVkorc1] = useState<Vkorc1Genotype>('unknown')
  const [cyp2c9, setCyp2c9] = useState<Cyp2c9Genotype>('unknown')
  const [race, setRace] = useState<WarfarinRace>('unknown')
  const [inducer, setInducer] = useState(false)
  const [amiodarone, setAmiodarone] = useState(false)

  const dose = useMemo(
    () =>
      iwpcDose({
        ageYears: Number(age),
        heightCm: Number(height),
        weightKg: Number(weight),
        vkorc1,
        cyp2c9,
        race,
        enzymeInducer: inducer,
        amiodarone,
      }),
    [age, height, weight, vkorc1, cyp2c9, race, inducer, amiodarone],
  )

  // 方案里存的是「单次剂量」，日总量 = 单次 × 每日次数
  const regimenDailyMg = current ? dailyDoseOf(current) : null
  const diff = dose && regimenDailyMg ? compareWithCurrent(dose, regimenDailyMg) : null

  return (
    <section className="panel">
      <div className="panel__head">
        <div>
          <div className="panel__title" style={{ fontSize: 15 }}>
            华法林剂量参考
          </div>
          <div className="panel__sub" style={{ fontSize: 11.5 }}>
            IWPC 2009 群体模型 · 填写参数后才计算，不是处方
          </div>
        </div>
      </div>
      <div className="panel__body">
        <div className="iwpc-grid">
          <label className="iwpc-field">
            <span>年龄（岁）</span>
            <input value={age} onChange={(e) => setAge(e.target.value)} inputMode="numeric" />
          </label>
          <label className="iwpc-field">
            <span>身高（cm）</span>
            <input value={height} onChange={(e) => setHeight(e.target.value)} inputMode="numeric" />
          </label>
          <label className="iwpc-field">
            <span>体重（kg）</span>
            <input value={weight} onChange={(e) => setWeight(e.target.value)} inputMode="numeric" />
          </label>
          <label className="iwpc-field">
            <span>VKORC1</span>
            <select value={vkorc1} onChange={(e) => setVkorc1(e.target.value as Vkorc1Genotype)}>
              {VKORC1_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label className="iwpc-field">
            <span>CYP2C9</span>
            <select value={cyp2c9} onChange={(e) => setCyp2c9(e.target.value as Cyp2c9Genotype)}>
              {CYP2C9_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label className="iwpc-field">
            <span>种族</span>
            <select value={race} onChange={(e) => setRace(e.target.value as WarfarinRace)}>
              {RACE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label className="iwpc-check">
            <input type="checkbox" checked={inducer} onChange={(e) => setInducer(e.target.checked)} />
            <span>合用酶诱导剂（利福平、卡马西平等）</span>
          </label>
          <label className="iwpc-check">
            <input
              type="checkbox"
              checked={amiodarone}
              onChange={(e) => setAmiodarone(e.target.checked)}
            />
            <span>合用胺碘酮</span>
          </label>
        </div>

        {dose ? (
          <div className="iwpc-out">
            <div className="iwpc-out__main">
              <strong>{dose.weeklyMg.toFixed(1)}</strong>
              <span>mg / 周</span>
              <em>≈ {dose.dailyMg.toFixed(1)} mg / 日</em>
            </div>
            <p className="iwpc-out__diff" style={{ color: 'var(--muted)' }}>
              这是按你填写的参数算出的<strong>群体模型估算</strong>，不是针对个人的结论；
              基因型未知时误差更大。
            </p>
            {diff !== null ? (
              <p className="iwpc-out__diff" data-warn={Math.abs(diff) > 60}>
                当前记录 {current?.doseMg} mg × {current?.times.length} 次 = {regimenDailyMg} mg/日，
                与模型估算相差 {Math.abs(diff).toFixed(0)}%（{diff >= 0 ? '高于' : '低于'}估算）。
                {Math.abs(diff) > 60
                  ? '差距较大，若 INR 未达标，值得带着基因型结果问一次医生。'
                  : '在模型误差范围内，但模型解释力有限，不能据此调量。'}
              </p>
            ) : (
              <p className="iwpc-out__diff">
                还没有添加华法林。添加后这里会显示与当前记录日总量的差异。
              </p>
            )}
            {dose.outsideTypicalRange ? (
              <p className="iwpc-out__diff" data-warn="true">
                结果落在常见维持剂量（2–10 mg/日）之外，请核对输入，并以医生判断为准。
              </p>
            ) : null}
          </div>
        ) : (
          <p className="iwpc-out__diff">
            填写年龄、身高、体重后才会计算。未填写时不给出任何剂量数字。
          </p>
        )}

        <p className="iwpc-note">
          该模型解释约 47% 的剂量变异，不适用于负荷剂量、严重肝病、心衰与妊娠；
          结果不能替代 INR 监测，也不构成处方建议。基因型或种族未知时按「未知」系数计算，误差更大。
          比较只支持「等剂量多次」；若早晚剂量不同，请按日总量自行核对。
        </p>
      </div>
    </section>
  )
}
