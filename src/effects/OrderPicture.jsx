// THE TWO PICTURES OF "HOW DID YOU GET YOUR ORDER?", the same for every shop: a paper bag with a hot cup, and a rider on a
// scooter. Black lines filled with cream, with a cream rim that keeps them clear on a dark card; the steam and the wind take
// the colour of the words around them. Shown on the rating page and in super admin's preview.
const CREAM = "#fffdf6";
const INK = "#17120f";
const RIM = 28;

const mark = (d, w, line = INK, fill = "none", at) => ({ d, w, line, fill, at }); // inside a shape: no rim
const rimmed = (d, w, fill, at) => ({ ...mark(d, w, INK, fill, at), rim: true });
const line = (d, w) => rimmed(d, w, "none");
const area = (d, at) => rimmed(d, 16, CREAM, at);
const solid = (d, w = 6, at) => rimmed(d, w, INK, at);
const limb = (d, w) => [line(d, w), mark(d, w - 32, CREAM)];
const disc = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const wheel = (x) => [solid(disc(x, 592, 62)), mark(disc(x, 592, 30), 0, CREAM, CREAM), solid(disc(x, 592, 8), 0)];
const HEAD = "translate(-116 42)";

const PICTURES = {
  pickup: {
    box: "16 0 636 662",
    air: "M474 196C460 176 488 160 474 138M530 196C516 176 544 160 530 138",
    shapes: [
      line("M172 190C172 60 330 60 330 190", 20),
      area("M70 186H432L456 620C457 634 450 640 438 640H64C52 640 45 634 46 620z"),
      mark("M70 238H434", 12),
      mark("M118 640L140 560L118 240", 10),
      mark("M196 238V292L214 278L232 292L250 278L268 292L286 278L304 292V238", 11),
      solid("M404 300H604L580 616C579 630 572 636 560 636H448C436 636 429 630 428 616z", 8),
      area("M392 262H616C624 262 628 266 628 274V296C628 304 624 308 616 308H392C384 308 380 304 380 296V274C380 266 384 262 392 262z"),
      area("M414 232H594L602 262H406z"),
      mark("M424 392H584L576 512H432z", 0, CREAM, CREAM),
    ],
  },
  delivery: {
    box: "-104 0 836 692",
    air: "M-84 300H-16M-94 372H-30M-76 444H-14",
    shapes: [
      // the scooter
      line("M520 300L592 560", 20),
      ...wheel(606),
      ...wheel(196),
      area("M516 560C520 512 566 484 616 492C660 499 690 530 694 566C660 545 630 542 600 545C570 548 545 556 516 560z"),
      area("M92 520C84 452 128 424 200 424H352C366 424 372 434 370 448L362 536C361 548 368 554 380 554H440C456 554 462 546 459 532L432 352C430 338 438 330 450 328L492 322C504 320 512 326 514 338L548 540C554 582 536 606 500 606H286C282 540 244 506 196 506C150 506 128 520 118 540C104 540 94 534 92 520z"),
      mark("M396 580H494M250 470H316", 12),
      solid("M168 398H344C360 398 362 424 346 424H160C146 424 148 398 168 398z", 12),
      // the box behind
      line("M60 420H190", 18),
      area("M34 232H178C186 232 190 236 190 244V396C190 404 186 408 178 408H34C26 408 22 404 22 396V244C22 236 26 232 34 232z"),
      solid("M24 262H188", 18),
      mark("M106 268V296", 18),
      mark("M54 372H92", 11),
      // the rider's body and leg, the handlebar and the light
      area("M262 408C246 340 244 280 266 232C280 204 330 194 356 214C378 232 376 280 366 330C362 356 360 384 360 408z"),
      ...limb("M296 396C350 372 398 380 420 404C436 424 424 470 414 516", 70),
      area("M378 512H446C452 520 486 526 492 548C493 556 490 558 482 558H384C376 558 374 554 374 546z"),
      area("M470 262H520C538 262 548 276 548 292C548 310 538 322 520 322H474z"),
      solid("M524 262C540 264 548 278 548 292C548 306 540 320 524 322z"),
      line("M500 262L462 236", 18),
      // the head, the helmet and the arm
      area("M372 96L380 124C386 152 412 172 446 172C476 172 490 160 491 139C500 137 508 130 505 121C502 112 493 106 493 94V70z", HEAD),
      mark("M462 141C470 147 480 146 487 139M412 108C416 130 428 148 446 164", 11, INK, "none", HEAD),
      mark("M465 103a7 9 0 1 0 14 0a7 9 0 1 0 -14 0z", 0, INK, INK, HEAD),
      solid("M362 112C352 40 392 2 438 2C486 2 512 32 514 68L540 78C540 84 536 86 530 86H470C440 86 424 96 418 118C410 126 368 126 362 112z", 6, HEAD),
      mark("M392 78C396 48 412 30 438 26", 12, CREAM, "none", HEAD),
      ...limb("M306 258C322 300 356 322 388 308C416 296 440 268 462 246", 58),
      solid("M446 226L484 250", 20),
    ],
  },
};

export default function OrderPicture({ of, className }) {
  const { box, air, shapes } = PICTURES[of];
  return (
    <svg className={className} viewBox={box} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={air} stroke="currentColor" strokeWidth="15" />
      {shapes.map((s, i) => s.rim && <path key={i} d={s.d} transform={s.at} fill={s.fill === "none" ? "none" : CREAM} stroke={CREAM} strokeWidth={s.w + RIM} />)}
      {shapes.map((s, i) => (
        <path key={i} d={s.d} transform={s.at} fill={s.fill} stroke={s.line} strokeWidth={s.w} />
      ))}
    </svg>
  );
}
