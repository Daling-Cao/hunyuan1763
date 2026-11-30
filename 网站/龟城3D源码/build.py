import subprocess, sys
# 统一委托给 Node 版 build.mjs（兼容无 Python 或有 Python 的环境，且只保留当前生效的文庙精修版资产）
subprocess.run(['node', 'build.mjs', *sys.argv[1:]], check=True)
