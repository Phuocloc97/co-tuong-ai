# Corresponding source

Pikafish 9a3bab4f

https://codeload.github.com/official-pikafish/Pikafish/tar.gz/9a3bab4f

Source archive SHA-256 8671f1dd8068e6dc62b6f0c35b5e1b3ce1e0ed45840ff446f93a0b612fcada85

source/ contains the build scripts and patches. GPL engines include their original source archive in source/downloads/. Activate Emscripten SDK 7.0.1 and run the following from the package root on Linux with CMake, Ninja, Git, curl and Python 3.11+.

```sh
cat pikafish.nnue.part??? > source/downloads/pikafish.nnue
INPUTS="$PWD/source/downloads" bash source/engine-src/pro/build.sh pikafish
```

- pikafish.nnue  SHA-256 071aefc0730e124876a97609a4a75624d62fa5d3155858c9646a1a8272e9e458
  https://github.com/official-pikafish/Networks/releases/download/master-net/pikafish.nnue
