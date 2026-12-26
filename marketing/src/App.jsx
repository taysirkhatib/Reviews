// RATELY.COM: one page. The sections, from top to bottom.
import "./styles/palette.css";
import "./styles/base.css";
import Header from "./sections/header/Header.jsx";
import Hero from "./sections/hero/Hero.jsx";
import { useEvening } from "./sections/hero/useEvening.js";
import Logos from "./sections/logos/Logos.jsx";
import Results from "./sections/results/Results.jsx";
import Steps from "./sections/steps/Steps.jsx";
import Measure from "./sections/measure/Measure.jsx";
import Branches from "./sections/branches/Branches.jsx";
import Report from "./sections/report/Report.jsx";
import Features from "./sections/features/Features.jsx";
import Pricing from "./sections/pricing/Pricing.jsx";
import Questions from "./sections/questions/Questions.jsx";
import Closing from "./sections/closing/Closing.jsx";
import Footer from "./sections/footer/Footer.jsx";
import { SharedPaints } from "./ui/drawing.jsx";

export default function App() {
  const evening = useEvening(); // the header's and the last screen's button play it too
  return (
    <>
      <SharedPaints />
      <Header evening={evening} />
      <main>
        <Hero evening={evening} />
        <Logos />
        <Results />
        <Steps />
        <Measure />
        <Branches />
        <Report />
        <Features />
        <Pricing />
        <Questions />
        <Closing evening={evening} />
      </main>
      <Footer />
    </>
  );
}
