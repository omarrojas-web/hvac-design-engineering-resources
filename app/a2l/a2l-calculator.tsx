"use client";

import { useMemo, useState } from "react";

type Refrigerant = "R-454B" | "R-32";
type Circulation = "yes" | "no";
type StandardMode = "15" | "15.2";
type DetectionMode = "with" | "without";
type Institution = "yes" | "no";

const SYSTEM_TYPES = ["RTU", "Residential Split", "Commercial Split", "DLS", "RAV Split", "VRF", "WSHP", "AHU", "PTAC", "VPAC"] as const;
const APPLICATIONS = ["Institutional", "Public Assembly", "Residential", "Commercial", "Industrial", "Mixed"] as const;
const LOCATIONS = ["Public Corridor/Lobby", "Lab >100 ft²/person", "Other"] as const;

const ROOM_LIMITS_152 = [
  [100, 6.9, 6.9], [125, 8.6, 8.6], [150, 10.3, 10.3], [175, 12.1, 11.1],
  [200, 13.8, 11.9], [225, 15.5, 12.6], [250, 17.2, 13.3], [275, 18.9, 13.9],
  [300, 20.7, 14.6], [325, 22.4, 15.2], [350, 24.1, 15.7], [375, 25.8, 16.3],
  [400, 27.6, 16.8], [425, 29.3, 17.3], [450, 31, 17.8], [475, 32.7, 18.3],
  [500, 34.4, 18.8], [525, 35.1, 19.3], [550, 35.1, 19.7], [575, 35.1, 20.2],
  [600, 35.1, 20.6], [625, 35.1, 21], [650, 35.1, 21.4], [675, 35.1, 21.8],
  [700, 35.1, 22.2], [725, 35.1, 22.6], [750, 35.1, 23], [775, 35.1, 23.4],
  [800, 35.1, 23.8], [825, 35.1, 24.1], [850, 35.1, 24.5], [875, 35.1, 24.9],
  [900, 35.1, 25.2], [925, 35.1, 25.6], [950, 35.1, 25.9], [975, 35.1, 26.2],
  [1000, 35.1, 26.6],
] as const;

const VENTILATION_LIMITS = [
  [0, 0, 0], [20, 0.8, 0.4], [40, 1.4, 0.7], [60, 2.2, 1.1], [80, 2.8, 1.4],
  [100, 3.6, 1.8], [120, 4.2, 2.1], [140, 5, 2.5], [160, 5.6, 2.8],
  [180, 6.4, 3.2], [200, 7, 3.5], [220, 8.4, 4.2], [240, 9.2, 4.6],
  [260, 10, 5], [280, 10.8, 5.4], [300, 11.6, 5.8], [320, 12.4, 6.2],
  [340, 13, 6.5], [360, 13.8, 6.9], [380, 14.6, 7.3], [400, 15.4, 7.7],
] as const;

const TABLE_7_1 = [
  [50, 4, 4, 4.3], [100, 6.9, 7.7, 8.6], [125, 8.6, 9.6, 10.7],
  [150, 10.3, 11.4, 12.8], [175, 11.1, 12.4, 13.8], [200, 11.9, 13.2, 14.8],
  [225, 12.6, 14, 15.7], [250, 13.3, 14.8, 16.5], [300, 14.5, 16.2, 18.1],
  [350, 15.7, 17.5, 19.6], [400, 16.8, 18.7, 20.9], [450, 17.8, 19.8, 22.2],
  [500, 18.8, 20.9, 23.4], [600, 20.6, 22.9, 25.6], [700, 22.2, 24.7, 27.7],
  [800, 23.7, 26.4, 29.6], [900, 25.2, 28, 31.4], [1000, 26.5, 29.6, 33.1],
  [1200, 29.1, 32.4, 36.3], [1400, 31.4, 35, 39.2], [1600, 33.6, 37.4, 41.9],
  [1800, 35.6, 39.7, 44.4], [2000, 37.5, 41.8, 46.8], [2250, 39.8, 44.3, 49.6],
  [2500, 42, 46.7, 52.3], [2750, 44, 49, 54.9], [3000, 46, 51.2, 57.3],
  [3500, 49.7, 55.3, 61.9], [4000, 53.1, 59.1, 66.2], [5000, 56.3, 62.7, 74],
  [6000, 59.4, 66.1, 81.1], [7000, 65, 72.4, 87.6], [8000, 70.2, 78.2, 93.6],
  [9000, 75.1, 83.6, 99.3], [10000, 79.6, 88.7, 104.7], [15000, 83.9, 93.5, 128.2],
  [20000, 102.8, 114.5, 148], [25000, 118.7, 132.2, 165.5], [28000, 140.5, 147.8, 175.1],
] as const;

const formatLb = (value: number) => `${value.toFixed(1)} lb`;
const numberOrZero = (value: number) => Number.isNaN(value) ? 0 : value;

type FlowStep = { label: string; answer: string; tone?: "yes" | "no" | "result" };

function evaluateStandard15Flow(
  systemType: string,
  charge: number,
  application: string,
  location: string,
) {
  const path: FlowStep[] = [{ label: "Required inputs complete?", answer: charge > 0 ? "Yes" : "No", tone: charge > 0 ? "yes" : "no" }];
  if (!(charge > 0)) return { code: "missing", title: "Enter a refrigerant charge", detail: "A positive charge is required to begin the procedure.", path, needsEdvc: false, pass: false };

  const residential = application === "Residential";
  path.push({ label: "Residential application?", answer: residential ? "Yes" : "No", tone: residential ? "yes" : "no" });
  if (residential) return { code: "standard152", title: "Continue with Standard 15.2", detail: "The workbook directs residential applications to the Standard 15.2 procedure.", path, needsEdvc: false, pass: false };

  const lowCharge = charge <= 6.6;
  path.push({ label: "System charge ≤ 6.6 lb?", answer: lowCharge ? "Yes" : "No", tone: lowCharge ? "yes" : "no" });
  if (lowCharge) {
    const corridor = location === "Public Corridor/Lobby";
    path.push({ label: "Public corridor or lobby?", answer: corridor ? "Yes" : "No", tone: corridor ? "yes" : "no" });
    if (corridor) return { code: "edvc", title: "Complete the EDVC check", detail: "The selected path continues to the Standard 15 Section 7.6 concentration calculation.", path, needsEdvc: true, pass: false };
    return { code: "oem", title: "Complies when installed per listing and OEM instructions", detail: "This is the terminal result returned by the workbook flow procedure.", path, needsEdvc: false, pass: true };
  }

  const chargeAtMost22 = charge <= 22;
  path.push({ label: "System charge ≤ 22 lb?", answer: chargeAtMost22 ? "Yes" : "No", tone: chargeAtMost22 ? "yes" : "no" });
  if (chargeAtMost22) {
    const packagedCommercial = ["RTU", "WSHP", "PTAC", "VPAC"].includes(systemType) && application === "Commercial" && location !== "Public Corridor/Lobby";
    path.push({ label: "RTU, WSHP, PTAC, or VPAC in commercial non-corridor space?", answer: packagedCommercial ? "Yes" : "No", tone: packagedCommercial ? "yes" : "no" });
    if (packagedCommercial) return { code: "pass", title: "System charge in compliance", detail: "The selected system and occupancy reach the workbook's direct compliance outcome.", path, needsEdvc: false, pass: true };
  }

  const lab = location === "Lab >100 ft²/person";
  path.push({ label: "Laboratory with more than 100 ft² per person?", answer: lab ? "Yes" : "No", tone: lab ? "yes" : "no" });
  if (lab) return { code: "oem", title: "Complies when installed per listing and OEM instructions", detail: "This is the terminal result returned by the workbook flow procedure.", path, needsEdvc: false, pass: true };

  const industrial = application === "Industrial";
  path.push({ label: "Industrial application?", answer: industrial ? "Yes" : "No", tone: industrial ? "yes" : "no" });
  if (industrial) return { code: "industrial", title: "Check Section 7.3.3 conditions or complete EDVC check", detail: "The workbook permits the Section 7.3.3 route; otherwise continue to Section 7.6 below.", path, needsEdvc: true, pass: false };
  return { code: "edvc", title: "Complete the EDVC check", detail: "The selected path continues to the Standard 15 Section 7.6 concentration calculation.", path, needsEdvc: true, pass: false };
}

function FlowPath({ steps, title }: { steps: FlowStep[]; title: string }) {
  return (
    <ol className="compliancePath" aria-label="Selected compliance path">
      {steps.map((step, index) => (
        <li key={`${step.label}-${index}`} className={step.tone ?? ""}>
          <span>{String(index + 1).padStart(2, "0")}</span>
          <div><p>{step.label}</p><strong>{step.answer}</strong></div>
        </li>
      ))}
      <li className="result"><span>{String(steps.length + 1).padStart(2, "0")}</span><div><p>Selected outcome</p><strong>{title}</strong></div></li>
    </ol>
  );
}

function Standard15Calculator() {
  const [systemType, setSystemType] = useState<(typeof SYSTEM_TYPES)[number]>("RTU");
  const [charge, setCharge] = useState(23);
  const [application, setApplication] = useState<(typeof APPLICATIONS)[number]>("Industrial");
  const [location, setLocation] = useState<(typeof LOCATIONS)[number]>("Other");
  const [refrigerant, setRefrigerant] = useState<Refrigerant>("R-454B");
  const [detectionMode, setDetectionMode] = useState<DetectionMode>("with");
  const [area, setArea] = useState(261.8);
  const [ceilingHeight, setCeilingHeight] = useState(9);
  const [institution, setInstitution] = useState<Institution>("yes");
  const [tableArea, setTableArea] = useState(350);
  const [heightBand, setHeightBand] = useState<"7.2" | "8" | "9">("9");

  const flow = useMemo(() => evaluateStandard15Flow(systemType, charge, application, location), [systemType, charge, application, location]);
  const edvc = useMemo(() => {
    const focc = institution === "yes" ? 0.5 : 1;
    if (detectionMode === "with") {
      const lfl = refrigerant === "R-454B" ? 0.0185 : 0.0191;
      const volume = Math.max(area, 0) * Math.max(ceilingHeight, 0);
      const limit = volume * lfl * 0.5 * focc;
      return { limit, volume, factor: lfl, basisLabel: "LFL", basisValue: lfl.toFixed(4), complies: limit > charge };
    }
    const row = TABLE_7_1.find(([rowArea]) => rowArea === tableArea) ?? TABLE_7_1[0];
    const column = heightBand === "7.2" ? 1 : heightBand === "8" ? 2 : 3;
    const mdef = row[column];
    const flfl = refrigerant === "R-454B" ? 0.96 : 1;
    const limit = mdef * flfl * focc;
    return { limit, volume: mdef, factor: flfl, basisLabel: "FLFL", basisValue: flfl.toFixed(2), complies: limit > charge };
  }, [area, ceilingHeight, charge, detectionMode, heightBand, institution, refrigerant, tableArea]);

  const note = application === "Institutional"
    ? "Institutional occupancies require a refrigerant detection system compliant with Section 7.6.2.4."
    : application === "Mixed"
      ? "For mixed occupancies, the occupancy with the most stringent requirements governs."
      : null;

  return (
    <div className="standardCalculator standard15Calculator">
      <section className="standardIntro">
        <div><p className="sectionNumber">STANDARD 15</p><h2>Flow procedure and<br /><em>concentration check.</em></h2></div>
        <p>Follow the worksheet&apos;s Section 7.3 decision path first. When that path requires an EDVC check, continue with the Section 7.6 calculation.</p>
      </section>

      <div className="standard15Grid">
        <section className="a2lInputs">
          <div className="a2lPanelHead"><p>Section 7.3 flow inputs</p><span>Step 1</span></div>
          <div className="a2lFieldGrid">
            <label className="a2lField"><span>System type</span><select value={systemType} onChange={(event) => setSystemType(event.target.value as typeof systemType)}>{SYSTEM_TYPES.map((value) => <option key={value}>{value}</option>)}</select></label>
            <label className="a2lField"><span>Refrigerant</span><select value={refrigerant} onChange={(event) => setRefrigerant(event.target.value as Refrigerant)}><option>R-454B</option><option>R-32</option></select></label>
            <label className="a2lField"><span>System Charge (Ms) or Releasable Charge (Mrel)</span><div className="a2lInputWithUnit"><input type="number" min="0.1" step="0.1" value={charge || ""} onChange={(event) => setCharge(numberOrZero(event.target.valueAsNumber))} /><span>lb</span></div></label>
            <label className="a2lField"><span>Application</span><select value={application} onChange={(event) => setApplication(event.target.value as typeof application)}>{APPLICATIONS.map((value) => <option key={value}>{value}</option>)}</select></label>
            <label className="a2lField a2lWide"><span>System location</span><select value={location} onChange={(event) => setLocation(event.target.value as typeof location)}>{LOCATIONS.map((value) => <option key={value}>{value}</option>)}</select></label>
          </div>
          {note && <p className="a2lInlineNote">{note}</p>}
        </section>

        <section className={`flowPanel flow-${flow.code}`}>
          <div className="a2lPanelHead"><p>Compliance path</p><span>Live procedure</span></div>
          <FlowPath steps={flow.path} title={flow.title} />
          <div className="flowOutcome"><span>{flow.pass ? "Direct outcome" : flow.code === "standard152" ? "Route" : "Next action"}</span><strong>{flow.title}</strong><p>{flow.detail}</p></div>
        </section>
      </div>

      <section className={`edvcSection ${flow.needsEdvc ? "isReached" : "isOptional"}`}>
        <div className="edvcHead">
          <div><p className="sectionNumber">STANDARD 15 / SECTION 7.6</p><h3>EDVC concentration calculation</h3></div>
          <span>{flow.needsEdvc ? "Required by selected path" : "Not required by selected path"}</span>
        </div>
        <div className="edvcMode" role="group" aria-label="Detection system selection">
          <button className={detectionMode === "with" ? "active" : ""} onClick={() => setDetectionMode("with")}>With detection system</button>
          <button className={detectionMode === "without" ? "active" : ""} onClick={() => setDetectionMode("without")}>Without detection system</button>
        </div>
        <div className="edvcGrid">
          <div className="edvcFields">
            {detectionMode === "with" ? (
              <>
                <label className="a2lField"><span>Floor area</span><div className="a2lInputWithUnit"><input type="number" min="0" step="0.1" value={area || ""} onChange={(event) => setArea(numberOrZero(event.target.valueAsNumber))} /><span>ft²</span></div></label>
                <label className="a2lField"><span>Ceiling height</span><div className="a2lInputWithUnit"><input type="number" min="0" step="0.1" value={ceilingHeight || ""} onChange={(event) => setCeilingHeight(numberOrZero(event.target.valueAsNumber))} /><span>ft</span></div></label>
              </>
            ) : (
              <>
                <label className="a2lField"><span>Floor area</span><select value={tableArea} onChange={(event) => setTableArea(Number(event.target.value))}>{TABLE_7_1.map(([value]) => <option value={value} key={value}>{value.toLocaleString()} ft²</option>)}</select></label>
                <label className="a2lField"><span>Ceiling height band</span><select value={heightBand} onChange={(event) => setHeightBand(event.target.value as typeof heightBand)}><option value="7.2">7.2 ft</option><option value="8">8 ft</option><option value="9">9 ft or greater</option></select></label>
              </>
            )}
            <label className="a2lField"><span>Institutional occupancy?</span><select value={institution} onChange={(event) => setInstitution(event.target.value as Institution)}><option value="no">No</option><option value="yes">Yes</option></select></label>
          </div>
          <div className={`edvcResult ${edvc.complies ? "isPass" : "isFail"}`}>
            <p>Effective dispersal volume charge</p><strong>{formatLb(edvc.limit)}</strong>
            <span>{edvc.complies ? "Charge is below EDVC" : "Charge is not below EDVC"}</span>
            <dl><div><dt>{detectionMode === "with" ? "Veff" : "Mdef"}</dt><dd>{detectionMode === "with" ? `${edvc.volume.toFixed(1)} ft³` : formatLb(edvc.volume)}</dd></div><div><dt>{edvc.basisLabel}</dt><dd>{edvc.basisValue}</dd></div><div><dt>Focc</dt><dd>{institution === "yes" ? "0.50" : "1.00"}</dd></div><div><dt>System charge</dt><dd>{formatLb(charge)}</dd></div></dl>
          </div>
        </div>
      </section>
    </div>
  );
}

function Standard152Calculator() {
  const [systemName, setSystemName] = useState("HP A 2-1");
  const [refrigerant, setRefrigerant] = useState<Refrigerant>("R-454B");
  const [charge, setCharge] = useState(28);
  const [floorArea, setFloorArea] = useState(350);
  const [height, setHeight] = useState(9);
  const [circulation, setCirculation] = useState<Circulation>("yes");
  const [ventilation, setVentilation] = useState(0);

  const result = useMemo(() => {
    const m2 = refrigerant === "R-454B" ? 33.9 : 35;
    const concentrationFactor = refrigerant === "R-454B" ? 0.96 : 1;
    const roomRow = ROOM_LIMITS_152.find(([area]) => area === floorArea) ?? ROOM_LIMITS_152[0];
    const ventilationRow = VENTILATION_LIMITS.find(([rate]) => rate === ventilation) ?? VENTILATION_LIMITS[0];
    const hasCirculation = circulation === "yes";
    const validHeight = Number.isFinite(height) && height >= 2;
    const effectiveHeight = Math.min(Math.max(Number.isFinite(height) ? height : 2, 2), 9);
    const m = (hasCirculation ? roomRow[1] : roomRow[2]) * (effectiveHeight / 7.2);
    const mv = hasCirculation ? ventilationRow[1] : ventilationRow[2];
    const mmax = concentrationFactor * (m + mv);
    const validCharge = Number.isFinite(charge) && charge > 0;
    const passesGoal1 = validCharge && charge <= m2;
    const passesGoal2 = validHeight && validCharge && charge <= mmax;
    const complies = validCharge && validHeight && (charge <= 4 || (passesGoal1 && passesGoal2));
    return { m2, concentrationFactor, m, mv, mmax, validHeight, validCharge, passesGoal1, passesGoal2, complies, heightWasCapped: height > 9 };
  }, [charge, circulation, floorArea, height, refrigerant, ventilation]);

  const status = !result.validCharge ? "Enter a valid refrigerant charge" : !result.validHeight ? "Dispersal height must be at least 2 ft" : result.complies ? "Within calculated charge limit" : "Exceeds calculated charge limit";

  return (
    <div className="standardCalculator standard152Calculator">
      <section className="standardIntro">
        <div><p className="sectionNumber">STANDARD 15.2</p><h2>Room charge<br /><em>limit calculation.</em></h2></div>
        <p>Apply the worksheet&apos;s Figure 9-1 goals, Table 9-3 room value, dispersal-height adjustment, and Table 9-4 ventilation allowance.</p>
      </section>
      <div className="a2lCalculator">
        <section className="a2lInputs" aria-labelledby="calculator-inputs-152">
          <div className="a2lPanelHead"><p id="calculator-inputs-152">Project inputs</p><span>IP units</span></div>
          <div className="a2lFieldGrid">
            <label className="a2lField a2lWide"><span>System name</span><input value={systemName} onChange={(event) => setSystemName(event.target.value)} /></label>
            <label className="a2lField"><span>Refrigerant</span><select value={refrigerant} onChange={(event) => setRefrigerant(event.target.value as Refrigerant)}><option>R-454B</option><option>R-32</option></select></label>
            <label className="a2lField"><span>System or releasable charge</span><div className="a2lInputWithUnit"><input type="number" min="0.1" step="0.1" value={charge || ""} onChange={(event) => setCharge(numberOrZero(event.target.valueAsNumber))} /><span>lb</span></div></label>
            <label className="a2lField"><span>Floor area</span><select value={floorArea} onChange={(event) => setFloorArea(Number(event.target.value))}>{ROOM_LIMITS_152.map(([area]) => <option key={area} value={area}>{area.toLocaleString()} ft²</option>)}</select></label>
            <label className="a2lField"><span>Dispersal height</span><div className="a2lInputWithUnit"><input type="number" min="2" step="0.1" value={height || ""} onChange={(event) => setHeight(numberOrZero(event.target.valueAsNumber))} /><span>ft</span></div></label>
            <fieldset className="a2lField a2lWide a2lChoiceField"><legend>Continuous circulation or circulation initiated by leak detection?</legend><div className="a2lSegmented"><label><input type="radio" name="circulation" checked={circulation === "yes"} onChange={() => setCirculation("yes")} /><span>Yes</span></label><label><input type="radio" name="circulation" checked={circulation === "no"} onChange={() => setCirculation("no")} /><span>No</span></label></div></fieldset>
            <label className="a2lField a2lWide"><span>Ventilation rate</span><select value={ventilation} onChange={(event) => setVentilation(Number(event.target.value))}>{VENTILATION_LIMITS.map(([rate]) => <option key={rate} value={rate}>{rate === 400 ? "400 cfm or greater" : `${rate} cfm`}</option>)}</select></label>
          </div>
          {result.heightWasCapped && <p className="a2lInlineNote">Dispersal height above 9 ft is calculated as 9 ft, matching the workbook method.</p>}
        </section>
        <aside className={`a2lResults ${result.complies ? "isPass" : "isFail"}`} aria-live="polite">
          <div className="a2lPanelHead"><p>Calculation result</p><span>{systemName || "Unnamed system"}</span></div>
          <div className="a2lStatusMark" aria-hidden="true">{result.complies ? "✓" : "!"}</div><p className="a2lStatusLabel">{status}</p>
          <strong className="a2lLimit">{formatLb(result.mmax)}</strong><p className="a2lLimitLabel">Maximum calculated charge, mmax</p>
          <div className="a2lProgress" aria-hidden="true"><span style={{ width: `${Math.min((charge / Math.max(result.mmax, 0.1)) * 100, 100)}%` }} /></div>
          <div className="a2lChargeCompare"><span>Entered charge</span><strong>{formatLb(charge)}</strong></div>
          <div className="a2lChecks"><div><span className={result.passesGoal1 ? "pass" : "fail"}>{result.passesGoal1 ? "Pass" : "Review"}</span><p>Goal 1</p><strong>ms ≤ m₂ ({formatLb(result.m2)})</strong></div><div><span className={charge <= 4 || !result.passesGoal1 ? "neutral" : result.passesGoal2 ? "pass" : "fail"}>{charge <= 4 ? "Not required" : !result.passesGoal1 ? "Not reached" : result.passesGoal2 ? "Pass" : "Review"}</span><p>Goal 2</p><strong>ms or mrel ≤ mmax</strong></div></div>
        </aside>
        <section className="a2lBreakdown" aria-labelledby="calculation-breakdown-152">
          <div><p className="sectionNumber">CALCULATION BREAKDOWN</p><h2 id="calculation-breakdown-152">How the limit<br /><em>is assembled.</em></h2></div>
          <div className="a2lEquation"><div><span>C</span><strong>{result.concentrationFactor.toFixed(2)}</strong><p>Refrigerant concentration factor</p></div><b>×</b><div><span>( M</span><strong>{formatLb(result.m)}</strong><p>Table 9-3 value adjusted for dispersal height</p></div><b>+</b><div><span>MV )</span><strong>{formatLb(result.mv)}</strong><p>Additional charge permitted by ventilation</p></div><b>=</b><div className="a2lEquationResult"><span>mmax</span><strong>{formatLb(result.mmax)}</strong><p>Maximum calculated charge</p></div></div>
        </section>
      </div>
    </div>
  );
}

export default function A2LCalculator() {
  const [mode, setMode] = useState<StandardMode>("15");
  return (
    <section className="calculatorSuite">
      <div className="standardTabs" role="tablist" aria-label="Select refrigerant standard calculator">
        <button role="tab" aria-selected={mode === "15"} className={mode === "15" ? "active" : ""} onClick={() => setMode("15")}><span>01</span><strong>ASHRAE Standard 15</strong><small>Flow procedure + EDVC</small></button>
        <button role="tab" aria-selected={mode === "15.2"} className={mode === "15.2" ? "active" : ""} onClick={() => setMode("15.2")}><span>02</span><strong>ASHRAE Standard 15.2</strong><small>Room charge limit</small></button>
      </div>
      <div role="tabpanel">{mode === "15" ? <Standard15Calculator /> : <Standard152Calculator />}</div>
    </section>
  );
}
