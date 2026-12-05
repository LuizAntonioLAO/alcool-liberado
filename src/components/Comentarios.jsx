import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export default function Comentarios({ postSlug }) {
  const [lista, setLista] = useState([]);
  const [apelido, setApelido] = useState('');
  const [nota, setNota] = useState('');
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    async function carregar() {
      const { data } = await supabase
        .from('comentarios')
        .select('id, apelido, texto, nota, criado_em')
        .eq('post_slug', postSlug)
        .order('criado_em', { ascending: false });

      if (data) setLista(data);
    }
    carregar();
  }, [postSlug]);

  async function enviarComentario(e) {
    e.preventDefault();
    if (texto.trim().length < 2) return;

    setEnviando(true);
    setAviso('');

    const { data, error } = await supabase
      .from('comentarios')
      .insert([
        {
          post_slug: postSlug,
          apelido: apelido.trim() || 'Anônimo',
          texto: texto.trim(),
          nota: nota ? Number(nota) : null,
          aprovado: true,
        },
      ])
      .select('id, apelido, texto, nota, criado_em')
      .single();

    setEnviando(false);

    if (error) {
      console.error(error);
      setAviso('Erro ao enviar. Tente novamente.');
    } else {
      setLista((atual) => [data, ...atual]);
      setApelido('');
      setNota('');
      setTexto('');
      setAviso('Comentário publicado!');
    }
  }

  // Calcula a média apenas dos comentários que deram nota
  const comNota = lista.filter((c) => c.nota !== null && c.nota !== undefined);
  const mediaGalera =
    comNota.length > 0
      ? (comNota.reduce((soma, c) => soma + c.nota, 0) / comNota.length).toFixed(1)
      : null;

  return (
    <section className="comentarios-section">
      <div className="comentarios-header">
        <h3>Comentários ({lista.length})</h3>
        {mediaGalera && (
          <div className="media-galera">
            <span className="media-valor">★ {mediaGalera} / 10</span>
            <span className="media-qtd">
              Nota da galera ({comNota.length}{' '}
              {comNota.length === 1 ? 'avaliação' : 'avaliações'})
            </span>
          </div>
        )}
      </div>

      <form onSubmit={enviarComentario}>
        <div className="form-row">
          <input
            type="text"
            placeholder="Seu apelido (opcional)"
            value={apelido}
            onChange={(e) => setApelido(e.target.value)}
            maxLength={40}
          />
          <select value={nota} onChange={(e) => setNota(e.target.value)}>
            <option value="">Sua nota (opcional)</option>
            <option value="10">★ 10 / 10 - Obra-prima</option>
            <option value="9">★ 9 / 10 - Excelente</option>
            <option value="8">★ 8 / 10 - Muito boa</option>
            <option value="7">★ 7 / 10 - Boa</option>
            <option value="6">★ 6 / 10 - Razoável</option>
            <option value="5">★ 5 / 10 - Mediana</option>
            <option value="4">★ 4 / 10 - Fraca</option>
            <option value="3">★ 3 / 10 - Ruim</option>
            <option value="2">★ 2 / 10 - Bem ruim</option>
            <option value="1">★ 1 / 10 - Intragável</option>
          </select>
        </div>

        <textarea
          placeholder="O que achou dessa bebida ou drink?"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          required
          minLength={2}
          maxLength={1000}
          rows={3}
        />
        <button type="submit" disabled={enviando}>
          {enviando ? 'Enviando...' : 'Enviar comentário'}
        </button>
        {aviso && <p style={{ color: '#fbbf24', fontSize: '0.9rem' }}>{aviso}</p>}
      </form>

      <div>
        {lista.length === 0 ? (
          <p style={{ color: '#8a8073', fontSize: '0.9rem' }}>
            Nenhum comentário ainda. Seja o primeiro a avaliar!
          </p>
        ) : (
          lista.map((c) => (
            <div key={c.id}>
              <div className="comentario-topo">
                <div className="comentario-autor-wrap">
                  <strong>{c.apelido}</strong>
                  {c.nota && <span className="nota-pill">★ {c.nota} / 10</span>}
                </div>
                <span className="comentario-data">
                  {new Date(c.criado_em).toLocaleDateString('pt-BR')}
                </span>
              </div>
              <p style={{ color: '#e6dfd4', whiteSpace: 'pre-line', fontSize: '0.95rem' }}>
                {c.texto}
              </p>
            </div>
          ))
        )}
      </div>
    </section>
  );
}