// RATELY.COM: one page. The sections, from top to bottom.
import "./styles/palette.css";
import "./styles/base.css";
import Header from "./sections/header/Header.jsx";
import Hero from "./sections/hero/Hero.jsx";
import Logos from "./sections/logos/Logos.jsx";
import Results from "./sections/results/Results.jsx";
import Steps from "./sections/steps/Steps.jsx";
import Branches from "./sections/branches/Branches.jsx";
import Report from "./sections/report/Report.jsx";
import Features from "./sections/features/Features.jsx";
import Pricing from "./sections/pricing/Pricing.jsx";
import Questions from "./sections/questions/Questions.jsx";
import Closing from "./sections/closing/Closing.jsx";
import Footer from "./sections/footer/Footer.jsx";
import Demo from "./sections/demo/Demo.jsx";
import { SharedPaints } from "./ui/drawing.jsx";

export default function App() {
  return (
    <>
      <SharedPaints />
      <Header />
      <main>
        <Hero />
        <Logos />
        <Results />
        <Steps />
        <Branches />
        <Report />
        <Features />
        <Pricing />
        <Questions />
        <Closing />
      </main>
      <Footer />
      <Demo />
    </>
  );
}
