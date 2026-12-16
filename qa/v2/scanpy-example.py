from pathlib import Path
import hashlib, json, importlib.metadata
import scanpy as sc
import numpy as np

# Use only coordinates and labels already present in the public example.
file = Path('assets/examples/10x_pbmc68k_reduced.h5ad')
digest = hashlib.sha256(file.read_bytes()).hexdigest()
assert digest == 'e71d41e737c941559b7c57c9243bdb3d2c889c2adfdf00e3422ac6b46783676f'
adata = sc.read_h5ad(file)
xy = adata.obsm['X_umap']
assert xy.shape == (adata.n_obs, 2) and np.isfinite(xy).all()
labels = adata.obs['bulk_labels']
assert not labels.isna().any()
counts = labels.value_counts()
groups = [str(k) for k in counts.index if counts[k]]
data = dict(file=file.name,sha256=digest,source='https://github.com/scverse/scanpy/blob/1.10.4/src/scanpy/datasets/10x_pbmc68k_reduced.h5ad',
            scanpy=importlib.metadata.version('scanpy'),shape=list(adata.shape),
            groups=[[k,int(counts[k])] for k in groups],clusters=adata.obs['louvain'].nunique())
print(data)
data['points']=[[round(float(x),4),round(float(y),4),groups.index(str(k))] for (x,y),k in zip(xy,labels,strict=True)]
Path('desktop/scanpy-example.json').write_text(json.dumps(data,separators=(',',':'))+'\n',encoding='utf-8')
