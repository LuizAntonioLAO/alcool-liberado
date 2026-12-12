import { useEffect, useState } from 'react';
import { posts as postsFixos } from './data/posts';
import { supabase } from './lib/supabase';
import Comentarios from './components/Comentarios';

export default function App() {
  const [slugSelecionado, setSlugSelecionado] = useState(() =>
    new URLSearchParams(window.location.search).get('post')
  );
  const [copiado, setCopiado] = useState(false);
  const [filtro, setFiltro] = useState('Todos');
  const [busca, setBusca] = useState('');
  const [maiorDeIdade, setMaiorDeIdade] = useState(
    () => localStorage.getItem('maior18') === 'true'
  );
  const [bloqueado, setBloqueado] = useState(false);

  const [resenhasComunidade, setResenhasComunidade] = useState([]);
  const [modalAberto, setModalAberto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erroForm, setErroForm] = useState('');

  const [titulo, setTitulo] = useState('');
  const [subtitulo, setSubtitulo] = useState('');
  const [categoria, setCategoria] = useState('Resenha');
  const [autor, setAutor] = useState('');
  const [nota, setNota] = useState('8.5 / 10');
  const [teor, setTeor] = useState('');
  const [conteudo, setConteudo] = useState('');

  useEffect(() => {
    async function carregarResenhas() {
      const { data } = await supabase
        .from('resenhas')
        .select('*')
        .order('criado_em', { ascending: false });

      if (data) {
        const formatadas = data.map((r) => ({
          ...r,
          data: new Date(r.criado_em).toLocaleDateString('pt-BR'),
          daComunidade: true,
        }));
        setResenhasComunidade(formatadas);
      }
    }
    carregarResenhas();
  }, []);

  // Faz o botão Voltar do navegador funcionar com os links das resenhas
  useEffect(() => {
    function aoMudarUrl() {
      const params = new URLSearchParams(window.location.search);
      setSlugSelecionado(params.get('post'));
      setCopiado(false);
    }
    window.addEventListener('popstate', aoMudarUrl);
    return () => window.removeEventListener('popstate', aoMudarUrl);
  }, []);

  function abrirPost(slug) {
    setSlugSelecionado(slug);
    setCopiado(false);
    const url = new URL(window.location.href);
    if (slug) {
      url.searchParams.set('post', slug);
    } else {
      url.searchParams.delete('post');
    }
    window.history.pushState({}, '', url);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function compartilharPost(post) {
    const url = `${window.location.origin}/?post=${post.slug}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: `${post.titulo} — Álcool Liberado`,
          text: post.subtitulo,
          url,
        });
        return;
      } catch {
        // Usuário cancelou o menu de compartilhamento
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      window.prompt('Copie o link da resenha:', url);
    }
  }

  function confirmarIdade() {
    localStorage.setItem('maior18', 'true');
    setMaiorDeIdade(true);
  }

  function gerarSlug(texto) {
    return (
      texto
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') +
      '-' +
      Date.now().toString().slice(-4)
    );
  }

  async function enviarResenha(e) {
    e.preventDefault();
    setEnviando(true);
    setErroForm('');

    const novaResenha = {
      slug: gerarSlug(titulo),
      categoria,
      titulo: titulo.trim(),
      subtitulo: subtitulo.trim() || 'Resenha enviada pela comunidade.',
      autor: autor.trim() || 'Anônimo',
      nota: categoria === 'Drinks' ? 'Receita' : nota,
      teor: teor.trim() || 'Não informado',
      conteudo: conteudo.trim(),
      aprovado: true,
    };

    const { data, error } = await supabase
      .from('resenhas')
      .insert([novaResenha])
      .select()
      .single();

    setEnviando(false);

    if (error) {
      console.error(error);
      setErroForm('Não foi possível publicar. Confira se o texto tem pelo menos 10 caracteres.');
    } else {
      const formatada = {
        ...data,
        data: new Date(data.criado_em).toLocaleDateString('pt-BR'),
        daComunidade: true,
      };
      setResenhasComunidade((atual) => [formatada, ...atual]);
      setTitulo('');
      setSubtitulo('');
      setAutor('');
      setTeor('');
      setConteudo('');
      setModalAberto(false);
    }
  }

  if (!maiorDeIdade) {
    return (
      <div className="modal-overlay">
        <div className="modal-box age-gate">
          <div className="age-badge">18+</div>
          <h2>Álcool Liberado</h2>
          {bloqueado ? (
            <p>Acesso restrito a maiores de 18 anos. Beba com responsabilidade.</p>
          ) : (
            <>
              <p>
                Este site reúne resenhas de cachaças, licores e receitas de
                drinks. Você confirma ter 18 anos ou mais?
              </p>
              <div className="age-actions">
                <button onClick={confirmarIdade} className="btn-primary">
                  Sim, tenho 18+
                </button>
                <button
                  onClick={() => setBloqueado(true)}
                  className="btn-secondary"
                >
                  Não
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  const todosPosts = [
    ...resenhasComunidade,
    ...postsFixos.map((p) => ({ ...p, autor: 'Álcool Liberado', daComunidade: false })),
  ];

  const postSelecionado = slugSelecionado
    ? todosPosts.find((p) => p.slug === slugSelecionado) || null
    : null;

  const categorias = ['Todos', 'Resenha', 'Drinks', 'Comunidade'];
  const postsFiltrados = todosPosts.filter((p) => {
    const passaCategoria =
      filtro === 'Todos'
        ? true
        : filtro === 'Comunidade'
        ? p.daComunidade
        : p.categoria === filtro;

    const termo = busca.trim().toLowerCase();
    const passaBusca =
      !termo ||
      p.titulo.toLowerCase().includes(termo) ||
      p.subtitulo.toLowerCase().includes(termo);

    return passaCategoria && passaBusca;
  });

  const paragrafosPost = postSelecionado
    ? Array.isArray(postSelecionado.conteudo)
      ? postSelecionado.conteudo
      : postSelecionado.conteudo.split('\n').filter((linha) => linha.trim() !== '')
    : [];

  return (
    <div className="app-container">
      <header className="site-header">
        <div className="header-inner">
          <button className="logo-btn" onClick={() => abrirPost(null)}>
            <span className="logo-dot" /> Álcool Liberado
          </button>
          <button
            className="btn-primary btn-sm"
            onClick={() => setModalAberto(true)}
          >
            + Escrever Resenha
          </button>
        </div>
      </header>

      {!postSelecionado && (
        <section className="hero">
          <div className="hero-inner">
            <span className="hero-eyebrow">Diário de Degustação</span>
            <h1>Cachaças, licores e drinks sem frescura.</h1>
            <p>
              Resenhas diretas ao ponto sobre o que vale a pena colocar no copo —
              com espaço aberto para você publicar a sua opinião.
            </p>
          </div>
        </section>
      )}

      <main className="main-content">
        {postSelecionado ? (
          <article className="post-view">
            <div className="post-top-actions">
              <button
                className="btn-voltar"
                onClick={() => abrirPost(null)}
              >
                ← Voltar para todos os textos
              </button>
              <button
                type="button"
                className="btn-share"
                onClick={() => compartilharPost(postSelecionado)}
              >
                {copiado ? '✓ Link copiado!' : 'Compartilhar resenha'}
              </button>
            </div>

            <div className="post-meta">
              <span className="badge">{postSelecionado.categoria}</span>
              {postSelecionado.daComunidade && (
                <span className="badge badge-comunidade">Comunidade</span>
              )}
              <span>Por <strong>{postSelecionado.autor}</strong></span>
              <span>•</span>
              <span>{postSelecionado.data}</span>
              <span>•</span>
              <span>Teor: {postSelecionado.teor}</span>
              <span className="nota-pill">★ {postSelecionado.nota}</span>
            </div>

            <h1 className="post-title">{postSelecionado.titulo}</h1>
            <p className="post-subtitle">{postSelecionado.subtitulo}</p>

            <div className="post-body">
              {paragrafosPost.map((paragrafo, index) => (
                <p key={index}>{paragrafo}</p>
              ))}
            </div>

            <Comentarios postSlug={postSelecionado.slug} />
          </article>
        ) : (
          <>
            <div className="toolbar">
              <div className="filtros">
                {categorias.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setFiltro(cat)}
                    className={`filtro-btn ${filtro === cat ? 'ativo' : ''}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="search-wrap">
                <svg
                  className="search-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
                <input
                  type="text"
                  className="search-input"
                  placeholder="Buscar bebida ou drink..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                />
                {busca && (
                  <button
                    type="button"
                    className="search-clear"
                    onClick={() => setBusca('')}
                    aria-label="Limpar busca"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            <div className="feed-list">
              {postsFiltrados.map((post) => {
                const notaCurta = post.nota.includes('/')
                  ? post.nota.split('/')[0].trim()
                  : post.nota;

                return (
                  <article
                    key={post.slug}
                    className="feed-item"
                    onClick={() => abrirPost(post.slug)}
                  >
                    <div className="feed-main">
                      <div className="badges-row">
                        <span className="badge">{post.categoria}</span>
                        {post.daComunidade && (
                          <span className="badge badge-comunidade">Comunidade</span>
                        )}
                        <span className="feed-meta-inline">
                          {post.teor} • {post.data}
                        </span>
                      </div>
                      <h2>{post.titulo}</h2>
                      <p>{post.subtitulo}</p>
                      <span className="feed-autor">
                        Por <strong>{post.autor}</strong> · Ler resenha e comentários →
                      </span>
                    </div>

                    <div className="score-box">
                      <span className="score-number">{notaCurta}</span>
                      <span className="score-label">
                        {post.nota.includes('/') ? 'de 10' : 'guia'}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>

            {postsFiltrados.length === 0 && (
              <p className="empty-state">Nenhuma resenha encontrada para "{busca}".</p>
            )}
          </>
        )}
      </main>

      <footer className="site-footer">
        <p>Álcool Liberado • Beba com moderação. Conteúdo destinado a maiores de 18 anos.</p>
      </footer>

      {modalAberto && (
        <div className="modal-overlay" onClick={() => setModalAberto(false)}>
          <div className="modal-box modal-form" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Publicar sua resenha</h2>
              <button className="btn-fechar" onClick={() => setModalAberto(false)}>
                ✕
              </button>
            </div>
            <p className="modal-desc">
              Sem precisar criar conta. Escreva sua opinião sobre uma bebida ou compartilhe um drink.
            </p>

            <form onSubmit={enviarResenha} className="resenha-form">
              <div className="form-row">
                <input
                  type="text"
                  placeholder="Seu apelido (opcional)"
                  value={autor}
                  onChange={(e) => setAutor(e.target.value)}
                  maxLength={40}
                />
                <select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                  <option value="Resenha">Resenha</option>
                  <option value="Drinks">Drinks</option>
                </select>
              </div>

              <input
                type="text"
                placeholder="Título (ex: Cachaça Seleta: vale a pena?)"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                required
                minLength={3}
                maxLength={120}
              />

              <input
                type="text"
                placeholder="Resumo curto / subtítulo (opcional)"
                value={subtitulo}
                onChange={(e) => setSubtitulo(e.target.value)}
                maxLength={160}
              />

              <div className="form-row">
                <input
                  type="text"
                  placeholder="Teor alcoólico (ex: 40% vol.)"
                  value={teor}
                  onChange={(e) => setTeor(e.target.value)}
                  maxLength={25}
                />
                {categoria === 'Resenha' && (
                  <select value={nota} onChange={(e) => setNota(e.target.value)}>
                    <option value="10 / 10">Nota: 10 / 10</option>
                    <option value="9.0 / 10">Nota: 9.0 / 10</option>
                    <option value="8.5 / 10">Nota: 8.5 / 10</option>
                    <option value="8.0 / 10">Nota: 8.0 / 10</option>
                    <option value="7.0 / 10">Nota: 7.0 / 10</option>
                    <option value="6.0 / 10">Nota: 6.0 / 10</option>
                    <option value="5.0 / 10">Nota: 5.0 / 10</option>
                    <option value="3.0 / 10">Nota: 3.0 / 10</option>
                  </select>
                )}
              </div>

              <textarea
                placeholder="Escreva sua resenha ou receita completa aqui... (use Enter para separar parágrafos)"
                value={conteudo}
                onChange={(e) => setConteudo(e.target.value)}
                required
                minLength={10}
                maxLength={5000}
                rows={6}
              />

              {erroForm && <p className="erro-msg">{erroForm}</p>}

              <div className="form-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setModalAberto(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn-primary" disabled={enviando}>
                  {enviando ? 'Publicando...' : 'Publicar no site'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}