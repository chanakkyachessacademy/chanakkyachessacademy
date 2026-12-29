const redirects = async () => {
  const internetExplorerRedirect = {
    destination: '/ie-incompatible.html',
    has: [
      {
        type: 'header',
        key: 'user-agent',
        value: '(.*Trident.*)', // all ie browsers
      },
    ],
    permanent: false,
    source: '/:path((?!ie-incompatible.html$).*)', // all pages except the incompatibility page
  }

  const upgradeRedirect = {
    destination: '/plans',
    permanent: true,
    source: '/upgrade',
  }

  const stockfinshTypoRedirect = {
    destination: '/stockfish/:path*',
    permanent: true,
    source: '/stockfinsh/:path*',
  }

  const stockfishIndexRedirect = {
    destination: '/games',
    permanent: false,
    source: '/stockfish',
  }

  const studentPaths = ['quizzes', 'book-session', 'fees', 'guardian']
  const studentRedirects = studentPaths.map((path) => ({
    source: `/${path}/:path*`,
    destination: `/dashboard/${path}/:path*`,
    permanent: false,
  }))
  return [internetExplorerRedirect, upgradeRedirect, stockfinshTypoRedirect, stockfishIndexRedirect, ...studentRedirects]
}

export default redirects
