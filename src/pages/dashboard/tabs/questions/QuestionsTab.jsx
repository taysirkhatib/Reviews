import { QUESTIONS } from "../../../../config/questions";
import { average, formatAverage, percent } from "../../../../shared/lib/format";
import QuestionTrends from "../../components/charts/QuestionTrends";
import SpreadBars from "../../components/charts/SpreadBars";

// A trend line per question, then one box per question: average, ratings count, % satisfied, spread.
export default function QuestionsTab({ reviews, range }) {
  return (
    <>
      <section className="panel full panel-gap">
        <h3>QUESTION TRENDS</h3>
        <QuestionTrends reviews={reviews} range={range} />
      </section>
      <div className="qgrid">
        {QUESTIONS.map((question) => {
          const values = reviews.map((r) => r[question.key]).filter(Boolean);
          const satisfied = values.filter((v) => v >= 4).length;
          return (
            <section className="panel" key={question.key}>
              <h3>{question.label.toUpperCase()}</h3>
              <div className="q-head">
                <b>{formatAverage(average(reviews, question.key))}</b>
                <span className="legend">
                  / 5 · {values.length} ratings
                  {values.length > 0 && ` · ${percent(satisfied, values.length)}% satisfied`}
                </span>
              </div>
              <SpreadBars values={values} />
            </section>
          );
        })}
      </div>
    </>
  );
}
