import type { Metadata } from "next";
import A2LCalculator from "./a2l-calculator";

export const metadata: Metadata = {
  title: "A2L Refrigerant Charge Calculators — Beta | Omar Rojas",
  description: "Beta tool for following ASHRAE Standard 15 and Standard 15.2 refrigerant charge procedures, including the Section 7.3 flow path, EDVC, and room charge limits.",
  openGraph: { title: "A2L Refrigerant Charge Calculators | Omar Rojas", description: "Standard 15 flow and EDVC checks plus the Standard 15.2 room charge limit workflow.", images: [] },
  twitter: { card: "summary", title: "A2L Refrigerant Charge Calculators | Omar Rojas", description: "Standard 15 flow and EDVC checks plus the Standard 15.2 room charge limit workflow.", images: [] },
};

export default function A2LPage() {
  return (
    <main className="a2lPage">
      <nav className="nav a2lNav" aria-label="Main navigation">
        <a className="wordmark" href="/" aria-label="Omar Rojas HVAC resources home"><img className="brandLogo" src="/or-logo.png" alt="Omar Rojas logo" /><span>HVAC Resources</span></a>
        <div className="navLinks"><a href="/">Home</a><a href="/#resources">Resources</a></div>
      </nav>
      <header className="a2lHero">
        <div><p className="eyebrow"><span /> ASHRAE 15 and 15.2 workflows</p><h1>A2L Refrigerant<br />Charge <em>Calculators.</em></h1></div>
        <p>Choose the applicable standard, follow the highlighted compliance path, and check refrigerant charge against the corresponding space limits.</p>
      </header>
      <aside className="betaNotice" role="note" aria-label="Beta version disclaimer">
        <strong>BETA VERSION DISCLAIMER</strong>
        <p>This calculator is currently in beta. Results may contain errors or incomplete interpretations and must be independently verified against the applicable standards, codes, equipment listings, and manufacturer instructions before use.</p>
      </aside>
      <A2LCalculator />
      <section className="a2lMethod">
        <p className="sectionNumber">REFERENCE</p>
        <div><h2>Calculation basis</h2><p>The Standard 15 calculator follows the supplied workbook&apos;s Section 7.3 flow procedure and Section 7.6 EDVC calculations. The Standard 15.2 calculator follows Figure 9-1, Sections 9.5.1 and 9.5.2, and the workbook&apos;s Table 9-3 and Table 9-4 values for R-454B and R-32.</p><p className="a2lDisclaimer">The information contained herein is provided for informational purposes only for the designer of record’s evaluation. It does not constitute or imply any opinion, representation, or warranty whatsoever, including but not limited to the system design’s fitness for its intended purpose.</p></div>
      </section>
      <footer><div className="wordmark"><img className="brandLogo" src="/or-logo.png" alt="Omar Rojas logo" /><span>HVAC Resources</span></div><p>HVAC Design Engineering Resources by Omar Rojas</p><a href="/">Return home ↗</a></footer>
    </main>
  );
}
