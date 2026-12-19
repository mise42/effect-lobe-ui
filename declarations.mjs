// Bundler accepts extensionless local imports; ESM consumers using NodeNext require .js.
export const esmDeclaration = (source) =>
  source.replace(/(from\s+|import\()(['"])(\.{1,2}\/[^'"]+?)\2/g, (match, prefix, quote, path) =>
    path.endsWith('.js') ? match : `${prefix}${quote}${path}.js${quote}`,
  )
