// Entry point for the page item.html

import { renderItemMetadata } from './itemMetadata.js';
import { itemCoreView } from './itemCoreView.js';
import { initItemSiblings } from './itemSiblings.js';
import { initTabs } from '../ui/tabs.js';
import { initResizer } from '../ui/resizer.js';
import { initMirador } from './initMirador.js';
import { XSLtransform } from '../xml/xslRenderer.js';
import { normalizeVerseNumbers } from '../editorial/verseNumbers.js';
import { exportSvgToPdf } from './svgPdf.js';
import { exportDivToPdf } from './exportDivToPdf.js';
import { indentVersesFromDataIndent } from '../editorial/indentVerses.js'

export async function renderItemPage() {
  const itemId = new URLSearchParams(location.search).get('id');

  const [items, sources] = await Promise.all([
    fetch("json/items.json").then(r => r.json()),
    fetch("json/sources.json").then(r => r.json())
  ]);

  const item = items.find(i => i.id == itemId);
  const source = sources.find(s => s.id == item.source);

  // Item metadata
  renderItemMetadata(document.getElementById('metadata'), item, source);

  // Main item tab
  itemCoreView(document.getElementById('itemLeft'), item);

  // Create table of items on the right tab
  initItemSiblings({
    tableContainer: document.getElementById('itemsTable'),
    titleContainer: document.getElementById('itemRightTitleDiv'),
    selectedContainer: document.getElementById('selectedItemRight'),
    itemId,
    openItem: item => itemCoreView(document.getElementById('selectedItemRight'), item)
  });

  // Restore itemRightTable when itemRightButton is clicked
  document.getElementById('itemRightButton').addEventListener('click', e => {
    document.getElementById('itemRightTitleDiv').style.display = 'none';
    document.getElementById('selectedItemRight').style.display = 'none';
    document.getElementById('itemsTable').style.display = 'block';
  });

  initResizer({ resizerId: 'dragResizer' });

  initTabs({
    tabSelector: '.tablinks',
    panelSelector: '.tabcontent.right',
    defaultTabId: 'defaultOpenRight'
  });

  // Mirador tab
  initMirador(item, source);

  // French translation
  let container = document.getElementById("translation");
  try {
    container.append(await XSLtransform(`tei/${itemId}_PB.tei`, "xsl/french-translation.xsl"));
    indentVersesFromDataIndent(container);
    normalizeVerseNumbers(container, 5);
  } catch(e) {
    const span = document.createElement('span');
    span.setAttribute('data-i18n', 'inPreparation');
    container.append(span);
  }

  // Critical commentary
  container = document.getElementById('commentary')
  const res = await fetch(`html/abstract_items_meta/${item.abstract_item.replace('*', 'x')}.html`);
  const html = await res.text();
  if (html) {
    container.innerHTML = html;
  }
  else {
    container.setAttribute("data-i18n", "inPreparation");
  }

  //TODO: add the rest of the commentary

  // Setting filename and path for download options
  document.getElementById("tei-download").setAttribute("href", `tei/${itemId}.tei`);
  document.getElementById("tei-download").setAttribute("download", `${itemId}.tei`);
  document.getElementById("html-download").setAttribute("href", `html/plain_html/${itemId}.html`);
  document.getElementById("html-download").setAttribute("download", `${itemId}.html`);
  document.getElementById("tei-download-french").setAttribute("href", `tei/${itemId}_PB.tei`);
  document.getElementById("tei-download-french").setAttribute("download", `${itemId}_french.tei`);
  document.getElementById("html-download-french").setAttribute("href", `html/plain_html/${itemId}_PB.html`);
  document.getElementById("html-download-french").setAttribute("download", `${itemId}_french.html`);

  // PDF download for the main item
  if (item.SVGfiles) {
    document.getElementById("pdf-download").addEventListener("click", () => {
      //exportSvgToPdf(itemId);
      exportSvgToPdf(itemId, item.SVGfiles);
    });
    document.getElementById("pdf-download-text-container").classList.remove("hidden");
    document.getElementById("download-music-label").classList.remove("hidden");
    document.getElementById("pdf-download-text").addEventListener("click", () => {
      document.getElementById(`openText-${itemId}`).click();
      exportDivToPdf(document.querySelector(`#mainContainer-${itemId}`), `${itemId}.pdf`);
    });
  } else {
    document.getElementById("pdf-download").addEventListener("click", () => {
      exportDivToPdf(document.querySelector(`#mainContainer-${itemId}`), `${itemId}.pdf`);
    });
  }

  // PDF download for the french translation
  document.getElementById("pdf-download-french").addEventListener("click", () => {
      exportDivToPdf(document.querySelector("#translation"), `${itemId}-french.pdf`);
    });
}
