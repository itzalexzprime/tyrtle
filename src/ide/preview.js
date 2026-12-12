import { $, el } from './dom.js';

let builtFor = '';

function paintShape(context, shape, width, height) {
  // Turtle drawings measure from the middle of the canvas; gui shapes from the top left.
  const dx = shape.turtle ? width / 2 : 0;
  const dy = shape.turtle ? height / 2 : 0;
  context.fillStyle = shape.color;
  context.strokeStyle = shape.color;
  context.beginPath();
  if (shape.kind === 'line') {
    context.lineWidth = shape.width ?? 2;
    context.moveTo(shape.x + dx, shape.y + dy);
    context.lineTo(shape.x2 + dx, shape.y2 + dy);
    context.stroke();
  } else if (shape.kind === 'box') {
    context.fillRect(shape.x + dx, shape.y + dy, shape.w, shape.h);
  } else if (shape.kind === 'circle') {
    context.arc(shape.x + dx, shape.y + dy, Math.max(0, shape.r), 0, Math.PI * 2);
    context.fill();
  } else {
    context.font = `${shape.size}px Literata, serif`;
    context.fillText(shape.text, shape.x, shape.y);
  }
}

function widgetNode(widget, send) {
  if (widget.kind === 'label') return el('p', { class: 'label', 'data-id': widget.id });
  if (widget.kind === 'button') return el('button', { 'data-id': widget.id, onclick: () => send({ kind: 'click', id: widget.id }) });
  if (widget.kind === 'input') {
    return el('input', {
      'data-id': widget.id,
      'aria-label': widget.name,
      placeholder: widget.name,
      oninput: (event) => send({ kind: 'input', id: widget.id, value: event.target.value }),
    });
  }
  const size = (value) => Math.min(1000, Math.max(20, Math.floor(value)));
  return el('canvas', { width: size(widget.width), height: size(widget.height), 'data-id': widget.id });
}

// A program that only draws still gets a canvas to draw on.
function windowsOf(machine) {
  const windows = machine?.windows ?? [];
  const hasCanvas = windows.some((window) => window.widgets.some((widget) => widget.kind === 'canvas'));
  if (hasCanvas || !machine?.shapes.length) return windows;
  return [...windows, { title: 'Canvas', widgets: [{ id: 'auto', kind: 'canvas', width: 320, height: 320 }] }];
}

export function paintPreview(machine, send, run) {
  const windows = windowsOf(machine);
  const key = `${run}:${windows.map((w) => `${w.title}(${w.widgets.map((widget) => widget.id).join()})`).join()}`;
  const root = $('preview');
  if (key !== builtFor) {
    builtFor = key;
    root.replaceChildren(...(windows.length
      ? windows.map((window) => el('div', { class: 'window' }, el('h3', {}, window.title),
        el('div', { class: 'body' }, ...window.widgets.map((widget) => widgetNode(widget, send)))))
      : [el('p', { class: 'hint' }, 'A window you create with window "My Game" { ... } appears here.')]));
  }
  // Labels share a time budget: any left over are refreshed on a later frame.
  const deadline = performance.now() + 30;
  for (const widget of windows.flatMap((window) => window.widgets)) {
    const node = root.querySelector(`[data-id="${widget.id}"]`);
    if (widget.kind === 'label' || widget.kind === 'button') {
      const stamp = `${machine.version}:${machine.now}`;
      if (widget.seen !== stamp && performance.now() < deadline) {
        widget.seen = stamp;
        widget.text = machine.textOf(widget);
      }
      node.textContent = widget.text ?? '';
    }
    else if (widget.kind === 'input' && node !== document.activeElement) node.value = String(widget.cell.value ?? '');
    else if (widget.kind === 'canvas') {
      const context = node.getContext('2d');
      context.clearRect(0, 0, node.width, node.height);
      machine.shapes.forEach((shape) => paintShape(context, shape, node.width, node.height));
    }
  }
}
