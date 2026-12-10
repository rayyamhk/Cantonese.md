// Where code writes out the address of a page, rather than taking it from
// @/lib/addresses: a link's href, and the address the router goes to
const targets = [
  "JSXAttribute[name.name='href'] > Literal",
  "JSXAttribute[name.name='href'] > JSXExpressionContainer > Literal",
  "JSXAttribute[name.name='href'] > JSXExpressionContainer > TemplateLiteral > TemplateElement:first-child",
  "CallExpression[callee.object.name='router'][callee.property.name=/^(push|replace)$/] > Literal",
  "CallExpression[callee.object.name='router'][callee.property.name=/^(push|replace)$/] > TemplateLiteral > TemplateElement:first-child",
];

// For no-restricted-syntax
export const writtenOutAddresses = targets.map((target) => ({
  // On the site, but not a file in public/assets
  selector: `${target}[value=/^\\/(?!assets\\/)/], ${target}[value.raw=/^\\/(?!assets\\/)/]`,
  message:
    'Take the address of a page from @/lib/addresses, as docs/style-guide.md says.',
}));
