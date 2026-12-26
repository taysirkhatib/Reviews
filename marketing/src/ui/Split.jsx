// WORDS ON ONE SIDE, THEIR PICTURE ON THE OTHER; under 1180 px the words stand above it.
// text: the line under the title. note: the small line under the picture. pictureFirst: the picture is on the left.
import "./Split.css";

export default function Split({ id, title, text, picture, note, pictureFirst, children }) {
  return (
    <section className={pictureFirst ? "split is-picture-first" : "split"} id={id}>
      <div className="split-inner">
        <div className="split-words">
          <h2>{title}</h2>
          <p>{text}</p>
          {children}
        </div>
        <div className="split-picture">
          {picture}
          <p className="sample">{note}</p>
        </div>
      </div>
    </section>
  );
}
