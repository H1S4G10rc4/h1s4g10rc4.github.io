import { component, defineMarkdocConfig } from '@astrojs/markdoc/config';

const formula = {
  render: component('./src/components/Formula.astro'),
  attributes: { tex: { type: String, required: true } },
  selfClosing: true,
};
export default defineMarkdocConfig({
  tags: {
    math: { ...formula, inline: true },
    equation: { ...formula, attributes: { ...formula.attributes, display: { type: Boolean, default: true } } },
  },
});
