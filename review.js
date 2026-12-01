const list = document.querySelector('#projects');
const empty = document.querySelector('#empty');

for (const project of window.designReviews) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.id) || !project.name) continue;
  const entry = './projects/' + project.id + '/index.html';
  if (project.url !== entry) continue;

  const item = document.createElement('li');
  const link = document.createElement('a');
  link.href = entry;

  const name = document.createElement('h2');
  name.textContent = project.name;
  link.append(name);

  if (project.summary) {
    const summary = document.createElement('p');
    summary.textContent = project.summary;
    link.append(summary);
  }

  const details = [project.designer, project.date, project.audience].filter(Boolean);
  if (details.length) {
    const meta = document.createElement('p');
    meta.className = 'meta';
    meta.textContent = details.join(' · ');
    link.append(meta);
  }

  item.append(link);
  list.append(item);
}

list.hidden = list.childElementCount === 0;
empty.hidden = !list.hidden;
