"use client";

import { TOUR_COPY, type Exhibition } from "@/data/exhibitions";
import styles from "./Exhibition.module.css";

interface IntroPanelProps {
  readonly exhibition: Exhibition;
  readonly onEnter: () => void;
}

/** Portada del vestíbulo vacío: título, texto breve y entrada al recorrido. */
export function IntroPanel({ exhibition, onEnter }: IntroPanelProps) {
  return (
    <section className={styles.intro} aria-labelledby="intro-title">
      <p className={`kicker ${styles.introKicker}`}>
        {exhibition.kicker}
        <span>{exhibition.edition}</span>
      </p>
      <h1 id="intro-title" className={styles.introTitle}>
        {exhibition.titleLines[0]}
        <br />
        {exhibition.titleLines[1]}
      </h1>
      <p className={styles.introText}>{exhibition.intro}</p>
      <button type="button" className={styles.enterButton} onClick={onEnter}>
        {TOUR_COPY.enter} <span aria-hidden="true">↘</span>
      </button>
    </section>
  );
}
