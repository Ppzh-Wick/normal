import React, { useLayoutEffect, useRef } from 'react';
import './RelationPreview.css';

// Find a nearby opening without obscuring the original node or its neighbors.
function placeBeside(target, width, height, limits, obstacles) {
  const midX = (target.left + target.right - width) / 2;
  const midY = (target.top + target.bottom - height) / 2;
  const candidates = [];
  // Slide along each side too: a few pixels often clear a neighboring name.
  for (const gap of [8, 18, 32]) {
    for (const offset of [0, -12, 12, -28, 28, -48, 48, -72, 72, -96, 96]) {
      const x = Math.max(limits.left, Math.min(midX + offset, limits.right - width));
      const y = Math.max(limits.top, Math.min(midY + offset, limits.bottom - height));
      if (x < target.right && x + width > target.left)
        candidates.push([x, target.top - gap - height], [x, target.bottom + gap]);
      if (y < target.bottom && y + height > target.top)
        candidates.push([target.right + gap, y], [target.left - gap - width, y]);
    }
  }
  return candidates.find(([x, y]) =>
    x >= limits.left && x + width <= limits.right &&
    y >= limits.top && y + height <= limits.bottom &&
    obstacles.every(box => x + width + 4 <= box.left || x >= box.right + 4 ||
      y + height + 4 <= box.top || y >= box.bottom + 4)
  );
}

export default function RelationPreview({ node, svgRef, previewNearNode, showLabels, view, frame }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const preview = ref.current, svg = svgRef.current;
    if (!preview || !svg) return;
    preview.dataset.placement = 'legend';
    if (!previewNearNode) return;
    const slot = preview.parentElement;
    const id = CSS.escape(node.id);
    const target = svg.querySelector(`[data-relation-id="${id}"]`);
    if (!target) return;

    const header = document.querySelector('.masthead');
    const edge = svg.querySelector(`[data-edge-id="${id}"]`);
    let generation = 0;
    function fallback() {
      const row = slot.getBoundingClientRect();
      const anchor = (edge?.matches(':hover') ? edge : target).getBoundingClientRect();
      const headerBottom = header?.getBoundingClientRect().bottom ?? 0;
      const rowVisible = row.top >= headerBottom && row.bottom <= window.innerHeight;
      if (rowVisible || !header || anchor.bottom <= headerBottom || anchor.top >= window.innerHeight) return;
      // When the reader scrolls past the legend, use the gap between the
      // exhibition title and directory in the pinned header.
      const brand = header.querySelector('.masthead-mark')?.getBoundingClientRect();
      const menu = header.querySelector('.menu-toggle')?.getBoundingClientRect();
      if (!brand || !menu || typeof preview.showPopover !== 'function') return;
      preview.dataset.placement = 'header';
      preview.style.setProperty('--header-start', `${brand.right + 16}px`);
      preview.style.setProperty('--header-width', `${menu.left - brand.right - 32}px`);
      preview.style.setProperty('--header-y', `${headerBottom - header.clientHeight / 2}px`);
      preview.setAttribute('popover', 'manual');
      preview.showPopover();
    }
    function position() {
      const current = ++generation;
      if (preview.hasAttribute('popover')) {
        preview.hidePopover();
        preview.removeAttribute('popover');
      }
      preview.dataset.placement = 'legend';
      const moving = [...svg.querySelectorAll('.atlas-camera,.atlas-arrival')]
        .flatMap(el => el.getAnimations())
        .filter(animation => animation.playState === 'running');
      if (moving.length) {
        fallback();
        Promise.allSettled(moving.map(animation => animation.finished)).then(() => {
          if (generation === current) position();
        });
        return;
      }
      preview.dataset.placement = 'node';
      const { width, height } = preview.getBoundingClientRect();
      const canvas = svg.getBoundingClientRect();
      const limits = {
        left: Math.max(0, canvas.left) + 5, right: Math.min(window.innerWidth, canvas.right) - 5,
        top: Math.max(header?.getBoundingClientRect().bottom || 0, canvas.top) + 5, bottom: Math.min(window.innerHeight, canvas.bottom) - 5,
      };
      // Include the full hit areas and relationship words, even while fading.
      const obstacles = [...svg.querySelectorAll('.atlas-node-hit,.atlas-node-portrait,.atlas-complete-name,.atlas-core-portrait,.atlas-core-name,.atlas-radial-relation')]
        .filter(el => !el.classList.contains('atlas-radial-relation') || showLabels ||
          el.parentElement.classList.contains('is-active') || Number(getComputedStyle(el).opacity) > 0.02)
        .map(el => el.getBoundingClientRect());
      const point = placeBeside(target.getBoundingClientRect(), width, height, limits, obstacles);
      if (point) {
        const origin = slot.getBoundingClientRect();
        preview.style.setProperty('--preview-x', `${point[0] - origin.left}px`);
        preview.style.setProperty('--preview-y', `${point[1] - origin.top}px`);
      } else {
        preview.dataset.placement = 'legend';
        fallback();
      }
    }

    position();
    const observer = new ResizeObserver(position);
    observer.observe(svg);
    observer.observe(slot);
    const visibility = new IntersectionObserver(position, {
      rootMargin: `-${header?.clientHeight || 0}px 0px 0px`, threshold: [0, 1],
    });
    visibility.observe(slot);
    visibility.observe(target);
    if (edge) visibility.observe(edge);
    visibility.observe(preview);
    document.fonts.addEventListener('loadingdone', position);
    return () => {
      ++generation;
      observer.disconnect();
      visibility.disconnect();
      if (preview.hasAttribute('popover')) {
        preview.hidePopover();
        preview.removeAttribute('popover');
      }
      document.fonts.removeEventListener('loadingdone', position);
    };
  }, [node.id, node.relationSummary, svgRef, previewNearNode, showLabels, view.x, view.y, view.scale, frame]);

  return <span ref={ref} className="atlas-relation-preview" role="tooltip"
    data-relation-preview={node.id} data-placement="legend">{node.relationSummary}</span>;
}
