import { useEffect, useState } from 'react';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';

export default function Surveys() {
  const { user } = useAuth();
  const [surveys, setSurveys] = useState([]);
  const [selected, setSelected] = useState(null);
  const [title, setTitle] = useState('');
  const [closesAt, setClosesAt] = useState('');
  const [qText, setQText] = useState('');
  const [qType, setQType] = useState('single_choice');
  const [qOptions, setQOptions] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  function checkOwner(survey) {
    const ownerId = survey?.owner?._id || survey?.owner;
    const currentUserId = user?._id || user?.id;
    return Boolean(ownerId && currentUserId && ownerId.toString() === currentUserId.toString());
  }

  // [FR4] Load visible surveys (published/closed for all users, drafts for owner)
  async function loadSurveys() {
    const res = await apiRequest('/surveys');
    if (res.success) {
      setSurveys(res.data || []);
    } else {
      setError(res.message);
    }
  }

  useEffect(() => {
    loadSurveys();
  }, []);

  // [FR3] Create a new Draft survey with title and future close date
  async function handleCreateSurvey(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    const res = await apiRequest('/surveys', 'POST', { title, closes_at: closesAt });
    if (!res.success) return setError(res.message);
    setTitle('');
    setClosesAt('');
    setNotice('Survey created as Draft');
    loadSurveys();
  }

  async function handleViewDetails(id) {
    setError('');
    if (selected?._id === id) {
      setSelected(null);
      return;
    }
    const res = await apiRequest(`/surveys/${id}`);
    if (!res.success) return setError(res.message);
    setSelected(res.data);
  }

  async function refreshDetails(id) {
    const res = await apiRequest(`/surveys/${id}`);
    if (res.success) setSelected(res.data);
  }

  // [FR3] Add Single Choice (2-5 options) or Text question to survey
  async function handleAddQuestion(e) {
    e.preventDefault();
    if (!selected) return;
    setError('');
    setNotice('');
    const options =
      qType === 'single_choice'
        ? qOptions.split(',').map((s) => s.trim()).filter(Boolean)
        : [];
    const res = await apiRequest(`/surveys/${selected._id}/questions`, 'POST', {
      text: qText,
      type: qType,
      options
    });
    if (!res.success) return setError(res.message);
    setQText('');
    setQOptions('');
    setNotice('Question added');
    refreshDetails(selected._id);
  }

  // [FR3] Delete a question (blocked on backend if a response exists)
  async function handleDeleteQuestion(questionId) {
    if (!selected) return;
    setError('');
    setNotice('');
    const res = await apiRequest(`/surveys/${selected._id}/questions/${questionId}`, 'DELETE');
    if (!res.success) return setError(res.message);
    setNotice('Question deleted');
    refreshDetails(selected._id);
  }

  // [FR4] Publish a Draft survey (requires at least 1 question)
  async function handlePublish(id) {
    setError('');
    setNotice('');
    const res = await apiRequest(`/surveys/${id}/publish`, 'PATCH');
    if (!res.success) return setError(res.message);
    setNotice('Survey published');
    loadSurveys();
    if (selected?._id === id) refreshDetails(id);
  }

  // [FR4] Manually close a Published survey
  async function handleClose(id) {
    setError('');
    setNotice('');
    const res = await apiRequest(`/surveys/${id}/close`, 'PATCH');
    if (!res.success) return setError(res.message);
    setNotice('Survey closed');
    loadSurveys();
    if (selected?._id === id) refreshDetails(id);
  }

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <h2>Surveys (F3 &amp; F4)</h2>
      {notice && <p style={{ color: 'green', fontWeight: 600 }}>{notice}</p>}
      {error && <p style={{ color: 'crimson', fontWeight: 600 }}>{error}</p>}

      <form onSubmit={handleCreateSurvey} style={{ border: '1px solid #ddd', padding: '1rem', borderRadius: '8px' }}>
        <h3>Create Survey (Draft)</h3>
        <div style={{ marginBottom: '0.5rem' }}>
          <label>Title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Survey title" required />
        </div>
        <div style={{ marginBottom: '0.5rem' }}>
          <label>Close Date (future)</label>
          <input type="datetime-local" value={closesAt} onChange={(e) => setClosesAt(e.target.value)} required />
        </div>
        <button type="submit">Create Draft Survey</button>
      </form>

      <div>
        <h3>Visible Surveys</h3>
        {surveys.length === 0 ? (
          <p>No surveys available.</p>
        ) : (
          surveys.map((s) => {
            const isMine = checkOwner(s);
            const isExpanded = selected?._id === s._id;
            return (
              <div key={s._id} style={{ border: '1px solid #ddd', padding: '1rem', borderRadius: '8px', marginBottom: '0.75rem' }}>
                <strong>{s.title}</strong> — <span>[{s.status.toUpperCase()}]</span>
                <p style={{ margin: '0.25rem 0', fontSize: '0.9rem' }}>
                  Owner: {s.owner?.name || s.owner} | Closes: {new Date(s.closes_at).toLocaleString()} | Accepts Responses: {String(s.accepts_responses)}
                </p>
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                  <button type="button" onClick={() => handleViewDetails(s._id)}>
                    {isExpanded ? 'Hide Questions' : 'View / Questions'}
                  </button>
                  {isMine && s.status === 'draft' && (
                    <button type="button" onClick={() => handlePublish(s._id)}>Publish</button>
                  )}
                  {isMine && s.status === 'published' && (
                    <button type="button" onClick={() => handleClose(s._id)}>Close</button>
                  )}
                </div>

                {isExpanded && (
                  <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #ccc' }}>
                    <h4>Questions ({(selected.questions || []).length})</h4>
                    {(selected.questions || []).length === 0 ? (
                      <p style={{ fontSize: '0.9rem', color: '#666' }}>No questions added yet.</p>
                    ) : (
                      <ul>
                        {selected.questions.map((q) => (
                          <li key={q._id} style={{ marginBottom: '0.4rem' }}>
                            <strong>[{q.type}]</strong> {q.text}{' '}
                            {q.options?.length > 0 && `(${q.options.map((o) => o.text).join(', ')})`}
                            {checkOwner(selected) && (
                              <button
                                type="button"
                                style={{ marginLeft: '0.5rem' }}
                                onClick={() => handleDeleteQuestion(q._id)}
                              >
                                Delete
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}

                    {checkOwner(selected) && (
                      <form onSubmit={handleAddQuestion} style={{ marginTop: '1rem' }}>
                        <h4>Add Question</h4>
                        <input
                          value={qText}
                          onChange={(e) => setQText(e.target.value)}
                          placeholder="Question text"
                          required
                        />
                        <select
                          value={qType}
                          onChange={(e) => setQType(e.target.value)}
                          style={{ margin: '0.5rem 0', display: 'block', width: '100%' }}
                        >
                          <option value="single_choice">Single Choice (2-5 options)</option>
                          <option value="text">Text</option>
                        </select>
                        {qType === 'single_choice' && (
                          <input
                            value={qOptions}
                            onChange={(e) => setQOptions(e.target.value)}
                            placeholder="Options separated by comma (e.g. Yes, No)"
                            required
                          />
                        )}
                        <button type="submit" style={{ marginTop: '0.5rem' }}>Add Question</button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
