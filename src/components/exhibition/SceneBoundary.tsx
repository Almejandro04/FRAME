"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

interface SceneBoundaryProps {
  readonly children: ReactNode;
  readonly onError: () => void;
}

interface SceneBoundaryState {
  readonly failed: boolean;
}

/**
 * Si WebGL falla al montar la escena, se avisa al recorrido para mostrar la
 * vista estática. No se muestra ningún mensaje técnico al visitante.
 */
export class SceneBoundary extends Component<SceneBoundaryProps, SceneBoundaryState> {
  state: SceneBoundaryState = { failed: false };

  static getDerivedStateFromError(): SceneBoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("FRAME · la escena 3D no pudo iniciarse; se activa el modo estático.", error, info);
    this.props.onError();
  }

  render(): ReactNode {
    return this.state.failed ? null : this.props.children;
  }
}
