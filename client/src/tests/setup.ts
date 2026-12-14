import '@testing-library/jest-dom';

// Polyfill PointerEvent in JSDOM environment
class MockPointerEvent extends MouseEvent {
  pointerId: number;
  pointerType: string;
  constructor(type: string, params: PointerEventInit = {}) {
    super(type, params);
    this.pointerId = params.pointerId ?? 1;
    this.pointerType = params.pointerType ?? 'mouse';
  }
}

if (typeof window !== 'undefined') {
  window.PointerEvent = MockPointerEvent as any;
  global.PointerEvent = MockPointerEvent as any;
}

if (typeof document !== 'undefined' && !document.elementsFromPoint) {
  document.elementsFromPoint = () => [];
}
